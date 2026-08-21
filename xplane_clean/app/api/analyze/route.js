import { NextResponse } from "next/server";
import { sql, sqlBatch, initDb } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";

export const runtime = "nodejs";
export const maxDuration = 60;

// ─────────────────────────────────────────────────────────────
// GitHub request helper
// ─────────────────────────────────────────────────────────────

async function ghFetch(url) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "xPlaneAi",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  // IMPORTANT:
  // Only send Authorization when a real token exists.
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const res = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    let message = "";

    try {
      const errorData = await res.json();
      message = errorData.message || "";
    } catch {
      message = await res.text();
    }

    throw new Error(
      `GitHub API error ${res.status}${
        message ? `: ${message}` : ""
      }`
    );
  }

  return res.json();
}

// ─────────────────────────────────────────────────────────────
// Supported code files
// ─────────────────────────────────────────────────────────────

const CODE_EXTS = [
  ".js",
  ".ts",
  ".jsx",
  ".tsx",
  ".py",
  ".java",
  ".go",
  ".rs",
  ".cpp",
  ".c",
  ".cs",
  ".php",
  ".rb",
  ".md",
  ".json",
  ".yaml",
  ".yml",
  ".sh",
  ".html",
  ".css",
  ".scss",
  ".sql",
  ".txt",
];

// Directories we don't want to analyse
const IGNORE_DIRS = [
  "node_modules",
  ".git",
  ".next",
  "dist",
  "build",
  "coverage",
  ".vercel",
];

// ─────────────────────────────────────────────────────────────
// Parse GitHub URL
//
// Supports:
//
// https://github.com/user/repo
//
// AND
//
// https://github.com/user/repo/tree/main/folder
// ─────────────────────────────────────────────────────────────

function parseGitHubUrl(repoUrl) {
  try {
    const url = new URL(repoUrl);

    if (
      url.hostname !== "github.com" &&
      url.hostname !== "www.github.com"
    ) {
      throw new Error("URL must be a GitHub repository");
    }

    const parts = url.pathname
      .split("/")
      .filter(Boolean);

    if (parts.length < 2) {
      throw new Error("Invalid GitHub repository URL");
    }

    const owner = parts[0];

    const repo = parts[1].replace(
      /\.git$/,
      ""
    );

    let branch = null;
    let subfolder = "";

    // Example:
    // /bhargavcode4/xPlaneAi/tree/main/xplane_clean
    //
    // parts:
    // 0 bhargavcode4
    // 1 xPlaneAi
    // 2 tree
    // 3 main
    // 4 xplane_clean

    if (
      parts[2] === "tree" &&
      parts.length >= 4
    ) {
      branch = parts[3];

      subfolder = parts
        .slice(4)
        .join("/");
    }

    return {
      owner,
      repo,
      branch,
      subfolder,
    };
  } catch (error) {
    if (
      error.message.includes(
        "GitHub"
      )
    ) {
      throw error;
    }

    throw new Error(
      "Invalid GitHub URL"
    );
  }
}

// ─────────────────────────────────────────────────────────────
// Check whether path should be ignored
// ─────────────────────────────────────────────────────────────

function shouldIgnoreDir(path) {
  const parts = path.split("/");

  return parts.some((part) =>
    IGNORE_DIRS.includes(part)
  );
}

// ─────────────────────────────────────────────────────────────
// Check supported extension
// ─────────────────────────────────────────────────────────────

function isReadableFile(name) {
  const lower =
    name.toLowerCase();

  return CODE_EXTS.some((ext) =>
    lower.endsWith(ext)
  );
}

// ─────────────────────────────────────────────────────────────
// Read GitHub repository
// ─────────────────────────────────────────────────────────────

async function getRepoFiles(repoUrl) {
  const {
    owner,
    repo,
    branch,
    subfolder,
  } = parseGitHubUrl(repoUrl);

  console.log(
    "ANALYSING:",
    owner,
    repo,
    "branch:",
    branch,
    "folder:",
    subfolder
  );

  const files = [];

  // Start at root OR selected folder
  const queue = [
    subfolder || "",
  ];

  let directoriesChecked = 0;

  // Prevent accidentally walking a huge repo
  const MAX_DIRECTORIES = 100;
  const MAX_FILES = 15;

  while (
    queue.length > 0 &&
    files.length < MAX_FILES &&
    directoriesChecked <
      MAX_DIRECTORIES
  ) {
    const path =
      queue.shift();

    directoriesChecked++;

    let apiUrl =
      `https://api.github.com/repos/${owner}/${repo}/contents`;

    if (path) {
      apiUrl += `/${path
        .split("/")
        .map(encodeURIComponent)
        .join("/")}`;
    }

    if (branch) {
      apiUrl += `?ref=${encodeURIComponent(
        branch
      )}`;
    }

    console.log(
      "Checking GitHub path:",
      apiUrl
    );

    let items;

    try {
      items =
        await ghFetch(apiUrl);
    } catch (error) {
      console.error(
        "GitHub directory error:",
        error.message
      );

      // If even the first/root request fails,
      // show the REAL error instead of
      // "No readable files".
      if (
        directoriesChecked === 1
      ) {
        throw error;
      }

      continue;
    }

    const list = Array.isArray(
      items
    )
      ? items
      : [items];

    for (const item of list) {
      if (
        files.length >=
        MAX_FILES
      ) {
        break;
      }

      // ─────────────────────
      // Directory
      // ─────────────────────

      if (item.type === "dir") {
        if (
          !shouldIgnoreDir(
            item.path
          )
        ) {
          queue.push(
            item.path
          );
        }

        continue;
      }

      // ─────────────────────
      // File
      // ─────────────────────

      if (
        item.type !== "file"
      ) {
        continue;
      }

      if (
        !isReadableFile(
          item.name
        )
      ) {
        continue;
      }

      // Skip massive files
      if (
        item.size >
        100000
      ) {
        console.log(
          "Skipping large file:",
          item.path
        );

        continue;
      }

      if (
        !item.download_url
      ) {
        continue;
      }

      try {
        const raw =
          await fetch(
            item.download_url,
            {
              signal:
                AbortSignal.timeout(
                  8000
                ),
            }
          );

        if (!raw.ok) {
          console.error(
            "Could not download:",
            item.path,
            raw.status
          );

          continue;
        }

        const content =
          await raw.text();

        if (
          !content.trim()
        ) {
          continue;
        }

        files.push({
          name: item.path,

          // Keep enough code for useful RAG
          content:
            content.slice(
              0,
              6000
            ),
        });

        console.log(
          "Added file:",
          item.path
        );
      } catch (error) {
        console.error(
          "File read error:",
          item.path,
          error.message
        );
      }
    }
  }

  console.log(
    "TOTAL READABLE FILES:",
    files.length
  );

  return files;
}

// ─────────────────────────────────────────────────────────────
// Gemini Embeddings
// ─────────────────────────────────────────────────────────────

async function embed(text) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing");
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2:embedContent?key=${process.env.GEMINI_API_KEY}`,
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        content: {
          parts: [
            {
              text: text.slice(0, 8000),
            },
          ],
        },

        outputDimensionality: 768,
      }),
    }
  );

  const data = await res.json();

  if (!res.ok) {
    console.error("GEMINI EMBEDDING ERROR:", data);

    throw new Error(
      data.error?.message ||
      "Gemini embedding failed"
    );
  }

  const vector = data.embedding?.values;

  if (!vector) {
    throw new Error(
      "Gemini returned no embedding vector"
    );
  }

  return vector;
}

// ─────────────────────────────────────────────────────────────
// Repository display name
// ─────────────────────────────────────────────────────────────

function parseRepoName(url) {
  try {
    const {
      owner,
      repo,
      subfolder,
    } = parseGitHubUrl(url);

    if (subfolder) {
      return `${owner}/${repo}/${subfolder}`;
    }

    return `${owner}/${repo}`;
  } catch {
    return url;
  }
}

// ─────────────────────────────────────────────────────────────
// POST
// ─────────────────────────────────────────────────────────────

export async function POST(
  req
) {
  try {
    await initDb();

    const user =
      getAuthUser(req);

    if (!user) {
      return NextResponse.json(
        {
          error:
            "Unauthorized",
        },
        {
          status: 401,
        }
      );
    }

    const body =
      await req.json();

    const repoUrl =
      body.repoUrl?.trim();

    if (!repoUrl) {
      return NextResponse.json(
        {
          error:
            "repoUrl required",
        },
        {
          status: 400,
        }
      );
    }

    const repoName =
      parseRepoName(
        repoUrl
      );

    console.log(
      "Starting analysis:",
      repoUrl
    );

    // ─────────────────────
    // Check cache
    // ─────────────────────

    const existing =
      await sql(
        `
        SELECT id
        FROM repos
        WHERE user_id = ?
        AND repo_url = ?
        `,
        [
          user.id,
          repoUrl,
        ]
      );

    if (
      existing.rows.length >
      0
    ) {
      return NextResponse.json({
        ok: true,
        cached: true,
        repoId:
          existing.rows[0][0],
      });
    }

    // ─────────────────────
    // Read repository
    // ─────────────────────

    const files =
      await getRepoFiles(
        repoUrl
      );

    if (!files.length) {
      return NextResponse.json(
        {
          error:
            "Repository was found, but no supported source-code files could be read.",
        },
        {
          status: 400,
        }
      );
    }

    console.log(
      `Found ${files.length} readable files`
    );

    // ─────────────────────
    // Save repository
    // ─────────────────────

    const repoResult =
      await sql(
        `
        INSERT INTO repos
        (
          user_id,
          repo_url,
          repo_name
        )
        VALUES (?, ?, ?)
        `,
        [
          user.id,
          repoUrl,
          repoName,
        ]
      );

    const repoId =
      repoResult.lastInsertRowid;

    // ─────────────────────
    // Generate embeddings
    // ─────────────────────

    const insertStatements =
      [];

    for (const file of files) {
      // Better chunking than regex over everything
      const content =
        file.content;

      const chunkSize = 700;

      const overlap = 100;

      const chunks = [];

      for (
        let i = 0;
        i < content.length;
        i +=
          chunkSize - overlap
      ) {
        const chunk =
          content.slice(
            i,
            i + chunkSize
          );

        if (
          chunk.trim()
            .length > 30
        ) {
          chunks.push(
            chunk
          );
        }

        if (
          i + chunkSize >=
          content.length
        ) {
          break;
        }
      }

      for (const chunk of chunks) {
        const vector =
          await embed(
            chunk
          );

        insertStatements.push({
          sql: `
            INSERT INTO chunks
            (
              repo_id,
              file_name,
              chunk_text,
              embedding
            )
            VALUES (?, ?, ?, ?)
          `,

          args: [
            repoId,
            file.name,
            chunk,
            JSON.stringify(
              vector
            ),
          ],
        });
      }
    }

    if (
      insertStatements.length ===
      0
    ) {
      throw new Error(
        "No chunks were generated from the repository"
      );
    }

    await sqlBatch(
      insertStatements
    );

    console.log(
      "Analysis complete:",
      repoId
    );

    return NextResponse.json({
      ok: true,

      cached: false,

      repoId,

      fileCount:
        files.length,

      chunkCount:
        insertStatements.length,
    });
  } catch (e) {
    console.error(
      "ANALYZE ERROR:",
      e
    );

    return NextResponse.json(
      {
        error:
          e.message ||
          "Repository analysis failed",
      },
      {
        status: 500,
      }
    );
  }
}
