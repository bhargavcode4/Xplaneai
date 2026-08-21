import { sql } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";

export const runtime = "nodejs";
export const maxDuration = 60;

// ─────────────────────────────────────────────────────────────
// Gemini embedding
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

        // Keep the embedding size manageable.
        outputDimensionality: 768,
      }),
    }
  );

  const data = await res.json();

  if (!res.ok) {
    console.error("GEMINI EMBED ERROR:", data);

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
// Cosine similarity
// ─────────────────────────────────────────────────────────────

function cosine(a, b) {
  if (
    !Array.isArray(a) ||
    !Array.isArray(b) ||
    a.length !== b.length
  ) {
    return -1;
  }

  let dot = 0;
  let A = 0;
  let B = 0;

  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    A += a[i] * a[i];
    B += b[i] * b[i];
  }

  const denominator =
    Math.sqrt(A) * Math.sqrt(B);

  if (!denominator) {
    return -1;
  }

  return dot / denominator;
}

// ─────────────────────────────────────────────────────────────
// Retrieve top matching chunks
// ─────────────────────────────────────────────────────────────

async function retrieve(
  repoId,
  query,
  topN = 5
) {
  const qVec = await embed(query);

  const rows = await sql(
    `
    SELECT
      file_name,
      chunk_text,
      embedding
    FROM chunks
    WHERE repo_id = ?
    `,
    [repoId]
  );

  const scored = rows.rows
    .map((r) => {
      try {
        const storedVector =
          JSON.parse(r[2]);

        return {
          file: r[0],
          text: r[1],
          score: cosine(
            qVec,
            storedVector
          ),
        };
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .filter(
      (item) =>
        item.score !== -1
    )
    .sort(
      (a, b) =>
        b.score - a.score
    )
    .slice(0, topN);

  return scored;
}

// ─────────────────────────────────────────────────────────────
// Prompts
// ─────────────────────────────────────────────────────────────

const PROMPTS = {
  summary: `
You are a senior software engineer.

Analyse the supplied codebase context and provide a comprehensive project summary.

Include:
- Project purpose
- Main features
- Technology stack
- Architecture
- Important files
- Important components
- Data flow
- Backend/API flow
- AI/RAG flow if present

Use clear headings.
Do not invent features that are not supported by the provided code.
`,

  beginner: `
You are a patient programming teacher.

Explain this project to a complete beginner.

Explain:
- What the project does
- Why it exists
- What frontend means in this project
- What backend means in this project
- What database is used
- How data moves through the project
- How the major files work together

Use simple English and easy analogies.
Do not invent information that is not present in the code.
`,

  advanced: `
You are a staff-level software engineer.

Perform a deep technical analysis of the supplied codebase.

Discuss:
- Architecture
- API structure
- Data flow
- Database design
- Authentication
- Security
- Performance
- Scalability
- Error handling
- AI/RAG pipeline
- Potential improvements

Reference actual files from the supplied context whenever possible.
`,

  interview: `
You are a technical interviewer.

Generate 8 high-quality interview questions and detailed answers based specifically on this project.

Focus on:
- Architecture
- APIs
- Database
- Authentication
- RAG
- Embeddings
- Vector similarity
- Deployment
- Design decisions

Format exactly like:

Q: question
A: detailed answer
`,

  faq: `
You are a developer relations expert.

Generate 10 FAQs for a new developer who wants to understand this project.

Format exactly like:

Q: question
A: detailed answer
`,

  chat: `
You are a senior software engineer who has analysed this codebase.

Answer the user's question using the supplied repository context.

Reference specific files where useful.

If the answer cannot be determined from the provided code context, clearly say so instead of inventing an answer.
`,
};

// ─────────────────────────────────────────────────────────────
// Gemini text generation
// ─────────────────────────────────────────────────────────────

async function generateWithGemini(
  systemPrompt,
  userPrompt
) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error(
      "GEMINI_API_KEY is missing"
    );
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
    {
      method: "POST",

      headers: {
        "Content-Type":
          "application/json",
      },

      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: systemPrompt,
            },
          ],
        },

        contents: [
          {
            role: "user",

            parts: [
              {
                text: userPrompt,
              },
            ],
          },
        ],

        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 3000,
        },
      }),
    }
  );

  const data = await res.json();

  if (!res.ok) {
    console.error(
      "GEMINI GENERATE ERROR:",
      data
    );

    throw new Error(
      data.error?.message ||
        "Gemini generation failed"
    );
  }

  const parts =
    data.candidates?.[0]?.content
      ?.parts || [];

  const answer = parts
    .map((part) => part.text || "")
    .join("");

  if (!answer.trim()) {
    throw new Error(
      "Gemini returned an empty response"
    );
  }

  return answer;
}

// ─────────────────────────────────────────────────────────────
// POST
// ─────────────────────────────────────────────────────────────

export async function POST(req) {
  try {
    const user =
      getAuthUser(req);

    if (!user) {
      return new Response(
        "Unauthorized",
        {
          status: 401,
        }
      );
    }

    const {
      repoId,
      question,
      mode,
    } = await req.json();

    if (
      !repoId ||
      !question
    ) {
      return new Response(
        "Missing params",
        {
          status: 400,
        }
      );
    }

    // ─────────────────────────────
    // Check cached answer
    // ─────────────────────────────

    const cached = await sql(
      `
      SELECT answer
      FROM cached_answers
      WHERE repo_id = ?
      AND question = ?
      `,
      [
        repoId,
        question,
      ]
    );

    if (
      cached.rows.length >
      0
    ) {
      return new Response(
        cached.rows[0][0],
        {
          headers: {
            "Content-Type":
              "text/plain; charset=utf-8",
          },
        }
      );
    }

    // ─────────────────────────────
    // Retrieve relevant code
    // ─────────────────────────────

    const chunks =
      await retrieve(
        repoId,
        question,
        5
      );

    if (
      chunks.length === 0
    ) {
      throw new Error(
        "No matching code chunks were found for this repository"
      );
    }

    const context = chunks
      .map(
        (c) =>
          `[FILE: ${c.file}]\n${c.text}`
      )
      .join(
        "\n\n---\n\n"
      );

    // ─────────────────────────────
    // Build Gemini prompt
    // ─────────────────────────────

    const systemPrompt =
      PROMPTS[mode] ||
      PROMPTS.chat;

    const userPrompt = `
CODEBASE CONTEXT:

${context}

────────────────────────────

USER REQUEST:

${question}
`;

    // ─────────────────────────────
    // Generate answer using Gemini
    // ─────────────────────────────

    const fullAnswer =
      await generateWithGemini(
        systemPrompt,
        userPrompt
      );

    // ─────────────────────────────
    // Save answer to cache
    // ─────────────────────────────

    try {
      await sql(
        `
        INSERT INTO cached_answers
        (
          repo_id,
          question,
          answer
        )
        VALUES (?, ?, ?)
        `,
        [
          repoId,
          question,
          fullAnswer,
        ]
      );
    } catch (cacheError) {
      console.error(
        "CACHE ERROR:",
        cacheError.message
      );
    }

    // Your frontend streamFetch() can still read
    // a normal text response, so we do not actually
    // need Gemini streaming here.

    return new Response(
      fullAnswer,
      {
        headers: {
          "Content-Type":
            "text/plain; charset=utf-8",
        },
      }
    );
  } catch (e) {
    console.error(
      "CHAT ERROR:",
      e
    );

    return new Response(
      "Error: " +
        (e.message ||
          "Chat generation failed"),
      {
        status: 500,
      }
    );
  }
}
