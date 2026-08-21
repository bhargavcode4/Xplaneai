"use client";
import { useState, useRef, useEffect, useCallback } from "react";

// ── Design tokens ──────────────────────────────────────────────────────────
const T = {
  bg: "linear-gradient(145deg,#e8f7f7,#f0fafa 40%,#e4f4f7)",
  card: "rgba(255,255,255,0.82)",
  border: "rgba(13,148,136,0.18)",
  borderMed: "rgba(13,148,136,0.35)",
  teal: "#0d9488",
  cyan: "#06b6d4",
  grad: "linear-gradient(135deg,#0d9488,#06b6d4)",
  text: "#0f3d40",
  textMid: "#2d7a82",
  textMuted: "#6b9ea4",
  shadow: "rgba(13,148,136,0.12)",
  green: "#10b981",
  red: "#ef4444",
  amber: "#f59e0b",
};

// ── Dot canvas background ──────────────────────────────────────────────────
function DotBg() {
  const ref = useRef(null);
  const mouse = useRef({ x: -999, y: -999 });
  const dots = useRef([]);
  const raf = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const S = 30,
      R = 1.6,
      INF = 130,
      PX = 22;

    const init = () => {
      canvas.width = window.innerWidth;
      canvas.height = Math.max(
        window.innerHeight,
        document.body.scrollHeight
      );

      dots.current = [];

      for (let r = 0; r <= Math.ceil(canvas.height / S) + 2; r++) {
        for (let c = 0; c <= Math.ceil(canvas.width / S) + 2; c++) {
          dots.current.push({
            ox: c * S,
            oy: r * S,
            x: c * S,
            y: r * S,
          });
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const { x: mx, y: my } = mouse.current;

      for (const d of dots.current) {
        const dx = d.ox - mx;
        const dy = d.oy - my;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < INF && dist > 0) {
          const f = 1 - dist / INF;

          d.x +=
            (d.ox + (dx / dist) * f * PX - d.x) * 0.22;

          d.y +=
            (d.oy + (dy / dist) * f * PX - d.y) * 0.22;
        } else {
          d.x += (d.ox - d.x) * 0.09;
          d.y += (d.oy - d.y) * 0.09;
        }

        const p = Math.max(0, 1 - dist / INF);

        ctx.beginPath();
        ctx.arc(d.x, d.y, R + p * 1.5, 0, Math.PI * 2);

        ctx.fillStyle = `rgba(13,148,136,${0.1 + p * 0.42})`;

        ctx.fill();
      }

      raf.current = requestAnimationFrame(draw);
    };

    const onMove = (e) => {
      mouse.current = {
        x: e.clientX + window.scrollX,
        y: e.clientY + window.scrollY,
      };
    };

    const onResize = () => init();

    init();
    draw();

    window.addEventListener("mousemove", onMove);
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf.current);

      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 0,
      }}
    />
  );
}

// ── Small reusable pieces ──────────────────────────────────────────────────

const Spin = ({ s = 14 }) => (
  <span
    style={{
      display: "inline-block",
      width: s,
      height: s,
      border: `2px solid rgba(13,148,136,0.2)`,
      borderTop: `2px solid #0d9488`,
      borderRadius: "50%",
      animation: "xspin .7s linear infinite",
      flexShrink: 0,
    }}
  />
);

const GradTxt = ({ children, style = {} }) => (
  <span
    style={{
      background: T.grad,
      WebkitBackgroundClip: "text",
      WebkitTextFillColor: "transparent",
      ...style,
    }}
  >
    {children}
  </span>
);

const Card = ({ children, style = {} }) => (
  <div
    style={{
      background: T.card,
      backdropFilter: "blur(16px)",
      WebkitBackdropFilter: "blur(16px)",
      borderRadius: 16,
      border: `1px solid ${T.border}`,
      boxShadow: `0 4px 28px ${T.shadow}`,
      ...style,
    }}
  >
    {children}
  </div>
);

const TBtn = ({
  children,
  onClick,
  disabled,
  style = {},
}) => (
  <button
    onClick={onClick}
    disabled={disabled}
    style={{
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      background: disabled
        ? "rgba(13,148,136,0.25)"
        : T.grad,
      color: "#fff",
      border: "none",
      borderRadius: 10,
      cursor: disabled ? "not-allowed" : "pointer",
      fontFamily: "'Nunito',sans-serif",
      fontWeight: 700,
      fontSize: 13,
      padding: "11px 20px",
      transition: "all .22s",
      boxShadow: disabled
        ? "none"
        : `0 4px 16px rgba(13,148,136,0.28)`,
      ...style,
    }}
  >
    {children}
  </button>
);

const GBtn = ({
  children,
  onClick,
  style = {},
}) => (
  <button
    onClick={onClick}
    style={{
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      background: "rgba(255,255,255,0.78)",
      color: T.textMid,
      border: `1px solid ${T.border}`,
      borderRadius: 10,
      cursor: "pointer",
      fontFamily: "'Nunito',sans-serif",
      fontWeight: 600,
      fontSize: 13,
      padding: "11px 20px",
      transition: "all .22s",
      ...style,
    }}
  >
    {children}
  </button>
);

const InputField = ({
  label,
  ...props
}) => (
  <div style={{ marginBottom: 13 }}>
    {label && (
      <label
        style={{
          fontSize: 11,
          fontWeight: 700,
          color: T.textMuted,
          display: "block",
          marginBottom: 4,
        }}
      >
        {label}
      </label>
    )}

    <input
      {...props}
      style={{
        width: "100%",
        background: "rgba(255,255,255,0.75)",
        border: `1px solid ${T.border}`,
        borderRadius: 10,
        padding: "11px 14px",
        fontSize: 13,
        color: T.text,
        outline: "none",
        fontFamily: "'Nunito',sans-serif",
        transition: "border-color .2s",
        ...props.style,
      }}
      onFocus={(e) =>
        (e.target.style.borderColor = T.teal)
      }
      onBlur={(e) =>
        (e.target.style.borderColor = T.border)
      }
    />
  </div>
);

const MsgBox = ({ msg, ok }) =>
  msg ? (
    <div
      style={{
        padding: "9px 13px",
        borderRadius: 9,
        fontSize: 12,
        marginBottom: 12,
        background: ok
          ? "rgba(16,185,129,0.08)"
          : "rgba(239,68,68,0.08)",
        border: `1px solid ${
          ok
            ? "rgba(16,185,129,0.25)"
            : "rgba(239,68,68,0.25)"
        }`,
        color: ok ? "#059669" : T.red,
      }}
    >
      {msg}
    </div>
  ) : null;

const Nav = ({
  user,
  historyCount,
  onHistory,
  onLogout,
}) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "11px 24px",
      background: "rgba(255,255,255,0.76)",
      backdropFilter: "blur(14px)",
      borderBottom: `1px solid ${T.border}`,
      boxShadow: `0 1px 14px ${T.shadow}`,
      position: "sticky",
      top: 0,
      zIndex: 10,
    }}
  >
    <div>
      <div
        style={{
          fontFamily: "'DM Serif Display',serif",
          fontSize: 18,
          background: T.grad,
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}
      >
        X-Plane{" "}
        <span
          style={{
            fontFamily:
              "'Cormorant Garamond',serif",
            fontStyle: "italic",
          }}
        >
          AI
        </span>
      </div>

      <div
        style={{
          fontSize: 10,
          color: T.textMuted,
          fontStyle: "italic",
          fontFamily:
            "'Cormorant Garamond',serif",
        }}
      >
        the AI to explain any project, any code,
        any language.
      </div>
    </div>

    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 9,
      }}
    >
      {historyCount > 0 && (
        <button
          onClick={onHistory}
          style={{
            padding: "6px 12px",
            background:
              "rgba(13,148,136,0.09)",
            border:
              "1px solid rgba(13,148,136,0.2)",
            borderRadius: 8,
            cursor: "pointer",
            fontSize: 12,
            fontWeight: 700,
            color: T.teal,
            fontFamily: "'Nunito',sans-serif",
          }}
        >
          History ({historyCount})
        </button>
      )}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 7,
          padding: "5px 11px",
          background:
            "rgba(255,255,255,0.75)",
          border: `1px solid ${T.border}`,
          borderRadius: 8,
        }}
      >
        <div
          style={{
            width: 24,
            height: 24,
            borderRadius: "50%",
            background: T.grad,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 11,
            fontWeight: 700,
            color: "#fff",
          }}
        >
          {user?.name?.[0]?.toUpperCase()}
        </div>

        <span
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: T.textMid,
          }}
        >
          {user?.name?.split(" ")[0]}
        </span>
      </div>

      <GBtn
        onClick={onLogout}
        style={{
          padding: "6px 12px",
          fontSize: 12,
        }}
      >
        Sign Out
      </GBtn>
    </div>
  </div>
);

// ── Streaming helper ───────────────────────────────────────────────────────
async function streamFetch(
  url,
  body,
  token,
  onChunk,
  onDone
) {
  const res = await fetch(url, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
      ...(token
        ? {
            Authorization: `Bearer ${token}`,
          }
        : {}),
    },

    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new Error(await res.text());
  }

  const reader = res.body.getReader();
  const dec = new TextDecoder();

  let full = "";

  while (true) {
    const { done, value } =
      await reader.read();

    if (done) break;

    full += dec.decode(value);

    onChunk(full);
  }

  onDone(full);
}

// ── CSS ────────────────────────────────────────────────────────────────────

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;1,400;1,600&family=DM+Serif+Display&family=Nunito:wght@400;600;700&display=swap');

*{
box-sizing:border-box;
margin:0;
padding:0;
}

@keyframes xspin{
to{transform:rotate(360deg);}
}

@keyframes xfadeUp{
from{
opacity:0;
transform:translateY(12px);
}

to{
opacity:1;
transform:translateY(0);
}
}

@keyframes xpop{
0%{
opacity:0;
transform:scale(.95);
}

100%{
opacity:1;
transform:scale(1);
}
}

@keyframes xblink{
50%{opacity:0;}
}

body{
background:#edf8f6;
font-family:'Nunito',sans-serif;
}

.xau .teal-tab-on{
background:linear-gradient(
135deg,
rgba(13,148,136,.14),
rgba(6,182,212,.10)
)!important;

color:#0d9488!important;

border-color:
rgba(13,148,136,0.4)!important;
}

.prose{
font-family:monospace;
font-size:13px;
line-height:1.82;
color:#2d7a82;
white-space:pre-wrap;
word-break:break-word;
}

::-webkit-scrollbar{
width:4px;
}

::-webkit-scrollbar-thumb{
background:rgba(13,148,136,0.22);
border-radius:4px;
}
`;

// ═══════════════════════════════════════════════════════════════════════════

export default function XPlane() {
  const [page, setPage] =
    useState("login");

  const [user, setUser] =
    useState(null);

  const [token, setToken] =
    useState(null);

  // Auth
  const [authMode, setAuthMode] =
    useState("login");

  const [authFields, setAuthFields] =
    useState({
      name: "",
      email: "",
      password: "",
      phone: "",
    });

  const [authMsg, setAuthMsg] =
    useState(null);

  const [authOk, setAuthOk] =
    useState(false);

  const [authLoading, setAuthLoading] =
    useState(false);

  // OTP
  const [otpDigits, setOtpDigits] =
    useState(["", "", "", "", "", ""]);

  const [otpPhone, setOtpPhone] =
    useState("");

  const [otpMsg, setOtpMsg] =
    useState(null);

  const [otpOk, setOtpOk] =
    useState(false);

  const [otpDevCode, setOtpDevCode] =
    useState("");

  const [otpLoading, setOtpLoading] =
    useState(false);

  const otpRefs = useRef([]);

  // Repo / analysis
  const [repoUrl, setRepoUrl] =
    useState("");

  const [repoId, setRepoId] =
    useState(null);

  const [repoName, setRepoName] =
    useState("");

  const [loadMsg, setLoadMsg] =
    useState("");

  const [loadP, setLoadP] =
    useState(0);

  const [
    displayChoice,
    setDisplayChoice,
  ] = useState(null);

  // Results
  const [
    activeSection,
    setActiveSection,
  ] = useState("summary");

  const [sections, setSections] =
    useState({
      summary: "",
      beginner: "",
      advanced: "",
      interview: "",
    });

  const [
    sectionLoading,
    setSectionLoading,
  ] = useState({});

  const [faqText, setFaqText] =
    useState("");

  const [faqLoading, setFaqLoading] =
    useState(false);

  // History
  const [history, setHistory] =
    useState([]);

  const af = (k) => (v) =>
    setAuthFields((p) => ({
      ...p,
      [k]: v,
    }));

  const rName =
    repoUrl
      .replace(
        /https?:\/\/github\.com\//,
        ""
      )
      .replace(/\/+$/, "") ||
    "repository";

  // ── Load history ───────────────────────────

  const loadHistory = useCallback(
    async (tok) => {
      try {
        const res = await fetch(
          "/api/history",
          {
            headers: {
              Authorization: `Bearer ${tok}`,
            },
          }
        );

        const data = await res.json();

        if (data.history) {
          setHistory(data.history);
        }
      } catch {}
    },
    []
  );

  // ── Login ──────────────────────────────────

  const handleLogin = async () => {
    setAuthMsg(null);
    setAuthLoading(true);

    try {
      const res = await fetch(
        "/api/auth/login",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            email: authFields.email,
            password:
              authFields.password,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setAuthMsg(data.error);
        setAuthOk(false);
        setAuthLoading(false);
        return;
      }

      setUser({
        name: data.name,
        email: data.email,
      });

      setToken(
        data.token || "cookie"
      );

      await loadHistory(
        data.token || "cookie"
      );

      setPage("home");
    } catch {
      setAuthMsg("Network error");
      setAuthOk(false);
    }

    setAuthLoading(false);
  };

  // ── Signup ─────────────────────────────────

  const handleSignup = async () => {
    setAuthMsg(null);
    setAuthLoading(true);

    try {
      const res = await fetch(
        "/api/auth/signup",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify(
            authFields
          ),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setAuthMsg(data.error);
        setAuthOk(false);
        setAuthLoading(false);
        return;
      }

      setUser({
        name: data.name,
        email: data.email,
      });

      setPage("home");
    } catch {
      setAuthMsg("Network error");
      setAuthOk(false);
    }

    setAuthLoading(false);
  };

  // ── OTP send ───────────────────────────────

  const sendOtp = async () => {
    const phone = authFields.phone;

    if (!phone) {
      setAuthMsg(
        "Enter your phone number first"
      );

      setAuthOk(false);

      return;
    }

    setOtpPhone(phone);

    setOtpMsg(null);

    setOtpLoading(true);

    try {
      const res = await fetch(
        "/api/auth/send-otp",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            phone,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setOtpMsg(data.error);

        setOtpOk(false);

        setOtpLoading(false);

        return;
      }

      if (data.code) {
        setOtpDevCode(data.code);
      }

      setOtpDigits([
        "",
        "",
        "",
        "",
        "",
        "",
      ]);

      setPage("otp");
    } catch {
      setOtpMsg("Network error");

      setOtpOk(false);
    }

    setOtpLoading(false);
  };

  // ── OTP verify ─────────────────────────────

  const verifyOtp = async () => {
    const code =
      otpDigits.join("");

    if (code.length !== 6) {
      setOtpMsg(
        "Enter all 6 digits"
      );

      setOtpOk(false);

      return;
    }

    setOtpLoading(true);

    setOtpMsg(null);

    try {
      const res = await fetch(
        "/api/auth/verify-otp",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            phone: otpPhone,
            code,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setOtpMsg(data.error);

        setOtpOk(false);

        setOtpLoading(false);

        return;
      }

      setUser({
        name: data.name,
        email: data.email,
      });

      await loadHistory("cookie");

      setPage("home");
    } catch {
      setOtpMsg("Network error");

      setOtpOk(false);
    }

    setOtpLoading(false);
  };

  const otpKey = (i, e) => {
    if (
      e.key === "Backspace" &&
      !otpDigits[i] &&
      i > 0
    ) {
      otpRefs.current[
        i - 1
      ]?.focus();
    }
  };

  const otpChange = (i, v) => {
    const d = [...otpDigits];

    d[i] = v.slice(-1);

    setOtpDigits(d);

    if (v && i < 5) {
      otpRefs.current[
        i + 1
      ]?.focus();
    }
  };

  // ── Analyse repo ───────────────────────────

  const startAnalyse = async () => {
    if (!repoUrl.trim()) return;

    setPage("loading");

    setLoadP(0);

    const msgs = [
      "Connecting to GitHub…",
      "Fetching file tree…",
      "Reading source files…",
      "Chunking (500–800 tokens)…",
      "Generating embeddings…",
      "Storing in Turso DB…",
      "Finalising RAG index…",
    ];

    let step = 0;

    const iv = setInterval(() => {
      if (step < msgs.length) {
        setLoadMsg(msgs[step]);

        setLoadP(
          Math.round(
            ((step + 1) /
              (msgs.length + 1)) *
              100
          )
        );

        step++;
      }
    }, 700);

    try {
      const res = await fetch(
        "/api/analyze",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            repoUrl,
          }),
        }
      );

      const data = await res.json();

      clearInterval(iv);

      if (!res.ok) {
        setPage("home");

        alert(
          "Error: " + data.error
        );

        return;
      }

      setRepoId(data.repoId);

      setRepoName(rName);

      setLoadMsg("All set!");

      setLoadP(100);

      await new Promise((r) =>
        setTimeout(r, 400)
      );

      setDisplayChoice(null);

      setSections({
        summary: "",
        beginner: "",
        advanced: "",
        interview: "",
      });

      setFaqText("");

      setPage("choice");

      await loadHistory(
        token || "cookie"
      );
    } catch (e) {
      clearInterval(iv);

      setPage("home");

      alert(
        "Error: " + e.message
      );
    }
  };

  // ── GENERATE SECTION — FIXED ─────────────────────────────

  const generateSection = async (
    mode,
    selectedRepoId = repoId
  ) => {
    if (!selectedRepoId) {
      setSections((p) => ({
        ...p,
        [mode]:
          "Error: Repository ID is missing. Please analyse the repository again.",
      }));

      setSectionLoading((p) => ({
        ...p,
        [mode]: false,
      }));

      return;
    }

    setSectionLoading((p) => ({
      ...p,
      [mode]: true,
    }));

    setSections((p) => ({
      ...p,
      [mode]: "",
    }));

    const questions = {
      summary:
        "Give a comprehensive project summary: what it does, tech stack, architecture, and key components.",

      beginner:
        "Explain this project to a complete beginner using simple analogies and plain English.",

      advanced:
        "Provide a deep technical analysis: architectural patterns, performance, security, and scalability.",

      interview:
        "Generate 8 high-quality technical interview Q&As about this codebase.",
    };

    try {
      await streamFetch(
        "/api/chat",

        {
          repoId:
            selectedRepoId,

          question:
            questions[mode],

          mode,
        },

        token,

        (t) =>
          setSections((p) => ({
            ...p,
            [mode]: t,
          })),

        () =>
          setSectionLoading(
            (p) => ({
              ...p,
              [mode]: false,
            })
          )
      );
    } catch (e) {
      setSections((p) => ({
        ...p,
        [mode]:
          "Error: " + e.message,
      }));

      setSectionLoading((p) => ({
        ...p,
        [mode]: false,
      }));
    }
  };

  const switchSection = (mode) => {
    setActiveSection(mode);

    if (!sections[mode]) {
      generateSection(mode);
    }
  };

  const confirmChoice = () => {
    if (!displayChoice) return;

    setPage("results");

    setActiveSection("summary");

    generateSection("summary");

    if (
      displayChoice ===
      "download"
    ) {
      setTimeout(
        () =>
          generateAllAndDownload(),
        200
      );
    }
  };

  const generateAllAndDownload =
    async () => {
      const modes = [
        "summary",
        "beginner",
        "advanced",
        "interview",
      ];

      const results = {};

      for (const mode of modes) {
        await new Promise(
          (resolve) => {
            streamFetch(
              "/api/chat",

              {
                repoId,

                question: `Generate the ${mode} analysis.`,

                mode,
              },

              token,

              (t) => {
                results[mode] = t;

                setSections((p) => ({
                  ...p,
                  [mode]: t,
                }));
              },

              () => resolve()
            );
          }
        );
      }

      const doc = buildDoc(
        repoUrl,
        rName,
        results
      );

      downloadTxt(
        `${rName.replace(
          "/",
          "_"
        )}_analysis.txt`,
        doc
      );
    };

  const generateFaq = async () => {
    setFaqLoading(true);

    setFaqText("");

    try {
      await streamFetch(
        "/api/chat",

        {
          repoId,

          question:
            "Generate 10 comprehensive FAQ entries for this project.",

          mode: "faq",
        },

        token,

        setFaqText,

        () =>
          setFaqLoading(false)
      );
    } catch (e) {
      setFaqText(
        "Error: " + e.message
      );

      setFaqLoading(false);
    }
  };

  // ── History delete ──────────────────────

  const deleteHistory = async (
    id
  ) => {
    await fetch(
      `/api/history?repoId=${id}`,
      {
        method: "DELETE",
      }
    );

    setHistory((p) =>
      p.filter(
        (h) => h.id !== id
      )
    );
  };

  // ── Download helpers ────────────────────

  const buildDoc = (
    url,
    name,
    data,
    faq = ""
  ) => `
╔══════════════════════════════════════════════════════════════╗
  X-PLANE AI — ANALYSIS REPORT
  Generated: ${new Date().toLocaleString()}
╚══════════════════════════════════════════════════════════════╝

Repository: ${url}
Project:    ${name}

${"═".repeat(62)}

1. SUMMARY
${"─".repeat(62)}
${data.summary || ""}

${"═".repeat(62)}

2. BEGINNER EXPLANATION
${"─".repeat(62)}
${data.beginner || ""}

${"═".repeat(62)}

3. ADVANCED TECHNICAL ANALYSIS
${"─".repeat(62)}
${data.advanced || ""}

${"═".repeat(62)}

4. INTERVIEW Q&A
${"─".repeat(62)}
${data.interview || ""}

${
  faq
    ? `
${"═".repeat(62)}

5. FREQUENTLY ASKED QUESTIONS
${"─".repeat(62)}
${faq}`
    : ""
}

${"═".repeat(62)}
  X-Plane AI • ${new Date().getFullYear()} • the AI to explain any project, any code, any language.
${"═".repeat(62)}
`;

  const downloadTxt = (
    name,
    content
  ) => {
    const a =
      document.createElement(
        "a"
      );

    a.href =
      URL.createObjectURL(
        new Blob([content], {
          type: "text/plain",
        })
      );

    a.download = name;

    a.click();
  };

  const logout = () => {
    setUser(null);

    setToken(null);

    setHistory([]);

    setSections({
      summary: "",
      beginner: "",
      advanced: "",
      interview: "",
    });

    setFaqText("");

    setPage("login");
  };

  const tabSections = [
    {
      id: "summary",
      label: "Summary",
    },
    {
      id: "beginner",
      label: "Beginner",
    },
    {
      id: "advanced",
      label: "Advanced",
    },
    {
      id: "interview",
      label: "Interview Q&A",
    },
  ];

  return (
    <div
      className="xau"
      style={{
        minHeight: "100vh",
        background: T.bg,
        position: "relative",
      }}
    >
      <style>{CSS}</style>

      <DotBg />

      <div
        style={{
          position: "relative",
          zIndex: 1,
        }}
      >
        {/* LOGIN */}

        {page === "login" && (
          <div
            style={{
              minHeight: "100vh",
              display: "flex",
              flexDirection:
                "column",
              alignItems: "center",
              justifyContent:
                "center",
              padding:
                "30px 16px",
            }}
          >
            <div
              style={{
                textAlign:
                  "center",
                marginBottom: 24,
              }}
            >
              <div
                style={{
                  fontFamily:
                    "'DM Serif Display',serif",
                  fontSize:
                    "clamp(34px,6vw,56px)",
                  background:
                    T.grad,
                  WebkitBackgroundClip:
                    "text",
                  WebkitTextFillColor:
                    "transparent",
                }}
              >
                X-Plane
              </div>

              <div
                style={{
                  fontFamily:
                    "'Cormorant Garamond',serif",
                  fontStyle:
                    "italic",
                  fontSize:
                    17,
                  color:
                    T.textMid,
                }}
              >
                the AI to explain
                any project, any
                code, any language.
              </div>
            </div>

            <Card
              style={{
                width: "100%",
                maxWidth: 380,
                padding: 26,
              }}
            >
              <div
                style={{
                  display: "flex",
                  marginBottom: 18,
                }}
              >
                {[
                  "login",
                  "signup",
                ].map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      setAuthMode(m);

                      setAuthMsg(
                        null
                      );
                    }}
                    style={{
                      flex: 1,
                      padding: 8,
                      border:
                        "none",
                      borderRadius:
                        8,
                      cursor:
                        "pointer",
                      background:
                        authMode ===
                        m
                          ? T.grad
                          : "transparent",
                      color:
                        authMode ===
                        m
                          ? "#fff"
                          : T.textMuted,
                    }}
                  >
                    {m === "login"
                      ? "Sign In"
                      : "Create Account"}
                  </button>
                ))}
              </div>

              {authMode ===
                "signup" && (
                <InputField
                  label="Full Name"
                  placeholder="Your full name"
                  value={
                    authFields.name
                  }
                  onChange={(e) =>
                    af("name")(
                      e.target
                        .value
                    )
                  }
                />
              )}

              <InputField
                label="Email"
                type="email"
                value={
                  authFields.email
                }
                onChange={(e) =>
                  af("email")(
                    e.target.value
                  )
                }
              />

              <InputField
                label="Phone"
                value={
                  authFields.phone
                }
                onChange={(e) =>
                  af("phone")(
                    e.target.value
                  )
                }
              />

              <InputField
                label="Password"
                type="password"
                value={
                  authFields.password
                }
                onChange={(e) =>
                  af("password")(
                    e.target.value
                  )
                }
              />

              <MsgBox
                msg={authMsg}
                ok={authOk}
              />

              <TBtn
                onClick={
                  authMode ===
                  "login"
                    ? handleLogin
                    : handleSignup
                }
                disabled={
                  authLoading
                }
                style={{
                  width: "100%",
                  marginBottom:
                    10,
                }}
              >
                {authLoading ? (
                  <Spin />
                ) : authMode ===
                  "login" ? (
                  "Sign In →"
                ) : (
                  "Create Account →"
                )}
              </TBtn>

              <GBtn
                onClick={sendOtp}
                style={{
                  width: "100%",
                }}
              >
                Send OTP to Phone
                Instead
              </GBtn>
            </Card>
          </div>
        )}

        {/* OTP */}

        {page === "otp" && (
          <div
            style={{
              minHeight: "100vh",
              display: "flex",
              alignItems:
                "center",
              justifyContent:
                "center",
            }}
          >
            <Card
              style={{
                width: "100%",
                maxWidth: 350,
                padding: 28,
                textAlign:
                  "center",
              }}
            >
              <h2
                style={{
                  color:
                    T.textMid,
                  marginBottom:
                    15,
                }}
              >
                Verify Your Phone
              </h2>

              <p>
                Code sent to{" "}
                {otpPhone}
              </p>

              <div
                style={{
                  display: "flex",
                  gap: 8,
                  justifyContent:
                    "center",
                  margin:
                    "20px 0",
                }}
              >
                {otpDigits.map(
                  (d, i) => (
                    <input
                      key={i}
                      ref={(el) =>
                        (otpRefs.current[
                          i
                        ] = el)
                      }
                      maxLength={1}
                      value={d}
                      onChange={(
                        e
                      ) =>
                        otpChange(
                          i,
                          e.target
                            .value
                        )
                      }
                      onKeyDown={(
                        e
                      ) =>
                        otpKey(
                          i,
                          e
                        )
                      }
                      style={{
                        width: 40,
                        height: 45,
                        textAlign:
                          "center",
                        fontSize:
                          20,
                      }}
                    />
                  )
                )}
              </div>

              <MsgBox
                msg={otpMsg}
                ok={otpOk}
              />

              {otpDevCode && (
                <p>
                  Dev OTP:{" "}
                  {otpDevCode}
                </p>
              )}

              <TBtn
                onClick={verifyOtp}
                disabled={
                  otpLoading
                }
                style={{
                  width: "100%",
                }}
              >
                Verify & Sign In
              </TBtn>
            </Card>
          </div>
        )}

        {/* HOME */}

        {page === "home" && (
          <>
            <Nav
              user={user}
              historyCount={
                history.length
              }
              onHistory={() =>
                setPage(
                  "history"
                )
              }
              onLogout={logout}
            />

            <div
              style={{
                maxWidth: 600,
                margin:
                  "40px auto",
                padding: 20,
              }}
            >
              <div
                style={{
                  textAlign:
                    "center",
                  marginBottom:
                    25,
                }}
              >
                <h1
                  style={{
                    color:
                      T.teal,
                    fontSize:
                      48,
                  }}
                >
                  X-Plane
                </h1>

                <p
                  style={{
                    color:
                      T.textMid,
                  }}
                >
                  the AI to explain
                  any project, any
                  code, any language.
                </p>
              </div>

              <Card
                style={{
                  padding: 22,
                }}
              >
                <input
                  value={repoUrl}
                  onChange={(e) =>
                    setRepoUrl(
                      e.target.value
                    )
                  }
                  placeholder="https://github.com/owner/repository"
                  style={{
                    width: "100%",
                    padding: 13,
                    marginBottom:
                      12,
                    border:
                      `1px solid ${T.border}`,
                    borderRadius:
                      10,
                  }}
                />

                <TBtn
                  onClick={
                    startAnalyse
                  }
                  style={{
                    width: "100%",
                  }}
                >
                  Analyse →
                </TBtn>
              </Card>

              {history.length >
                0 && (
                <div
                  style={{
                    marginTop: 25,
                  }}
                >
                  <p>
                    RECENT ANALYSES
                  </p>

                  {history
                    .slice(0, 3)
                    .map((h) => (
                      <Card
                        key={h.id}
                        style={{
                          padding:
                            15,
                          marginTop:
                            10,
                          cursor:
                            "pointer",
                        }}
                      >
                        <div
                          onClick={() => {
                            setRepoUrl(
                              h.url
                            );

                            setRepoId(
                              h.id
                            );

                            setRepoName(
                              h.name
                            );

                            setSections(
                              {
                                summary:
                                  "",
                                beginner:
                                  "",
                                advanced:
                                  "",
                                interview:
                                  "",
                              }
                            );

                            setPage(
                              "results"
                            );

                            setActiveSection(
                              "summary"
                            );

                            // IMPORTANT FIX
                            generateSection(
                              "summary",
                              h.id
                            );
                          }}
                        >
                          <strong>
                            {h.name}
                          </strong>

                          <p>
                            {h.date}
                          </p>
                        </div>
                      </Card>
                    ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* LOADING */}

        {page ===
          "loading" && (
          <div
            style={{
              minHeight:
                "100vh",
              display: "flex",
              alignItems:
                "center",
              justifyContent:
                "center",
            }}
          >
            <Card
              style={{
                padding: 40,
                textAlign:
                  "center",
                minWidth: 350,
              }}
            >
              <Spin s={30} />

              <h2>
                Processing
                Repository
              </h2>

              <p>{loadMsg}</p>

              <p>{loadP}%</p>
            </Card>
          </div>
        )}

        {/* CHOICE */}

        {page ===
          "choice" && (
          <div
            style={{
              maxWidth: 650,
              margin:
                "50px auto",
              padding: 20,
              textAlign:
                "center",
            }}
          >
            <h2>
              How would you like
              your analysis?
            </h2>

            <div
              style={{
                display: "flex",
                gap: 15,
                margin:
                  "30px 0",
              }}
            >
              <Card
                style={{
                  flex: 1,
                  padding: 30,
                  cursor:
                    "pointer",
                  border:
                    displayChoice ===
                    "screen"
                      ? `2px solid ${T.teal}`
                      : `1px solid ${T.border}`,
                }}
              >
                <div
                  onClick={() =>
                    setDisplayChoice(
                      "screen"
                    )
                  }
                >
                  Display on Screen
                </div>
              </Card>

              <Card
                style={{
                  flex: 1,
                  padding: 30,
                  cursor:
                    "pointer",
                  border:
                    displayChoice ===
                    "download"
                      ? `2px solid ${T.teal}`
                      : `1px solid ${T.border}`,
                }}
              >
                <div
                  onClick={() =>
                    setDisplayChoice(
                      "download"
                    )
                  }
                >
                  Download Document
                </div>
              </Card>
            </div>

            <TBtn
              onClick={
                confirmChoice
              }
              disabled={
                !displayChoice
              }
            >
              Continue →
            </TBtn>
          </div>
        )}

        {/* RESULTS */}

        {page ===
          "results" && (
          <>
            <div
              style={{
                padding:
                  "12px 24px",
                background:
                  "rgba(255,255,255,.8)",
                display: "flex",
                justifyContent:
                  "space-between",
              }}
            >
              <GBtn
                onClick={() =>
                  setPage("home")
                }
              >
                ⌂ Home
              </GBtn>

              <div>
                <strong>
                  Analysis Results
                </strong>

                <p>
                  {repoName ||
                    rName}
                </p>
              </div>

              <TBtn
                onClick={() => {
                  const doc =
                    buildDoc(
                      repoUrl,
                      rName,
                      sections
                    );

                  downloadTxt(
                    `${rName.replace(
                      "/",
                      "_"
                    )}_analysis.txt`,
                    doc
                  );
                }}
              >
                ↓ Download
              </TBtn>
            </div>

            <div
              style={{
                display: "flex",
                borderBottom:
                  `1px solid ${T.border}`,
              }}
            >
              {tabSections.map(
                (s) => (
                  <button
                    key={s.id}
                    onClick={() =>
                      switchSection(
                        s.id
                      )
                    }
                    style={{
                      padding:
                        "12px 20px",
                      border:
                        "none",
                      cursor:
                        "pointer",
                      background:
                        "transparent",
                      color:
                        activeSection ===
                        s.id
                          ? T.teal
                          : T.textMuted,
                    }}
                  >
                    {s.label}
                  </button>
                )
              )}
            </div>

            <div
              style={{
                maxWidth: 860,
                margin:
                  "30px auto",
                padding: 20,
              }}
            >
              {tabSections.map(
                (s) =>
                  s.id ===
                    activeSection && (
                    <div
                      key={s.id}
                    >
                      <h2>
                        {s.label}
                      </h2>

                      <Card
                        style={{
                          padding:
                            25,
                          minHeight:
                            240,
                          marginTop:
                            15,
                        }}
                      >
                        {sections[
                          s.id
                        ] ? (
                          <div className="prose">
                            {
                              sections[
                                s.id
                              ]
                            }
                          </div>
                        ) : sectionLoading[
                            s.id
                          ] ? (
                          <div>
                            Generating...
                            <Spin />
                          </div>
                        ) : (
                          <p>
                            Select the
                            section to
                            generate.
                          </p>
                        )}
                      </Card>
                    </div>
                  )
              )}

              {!Object.values(
                sectionLoading
              ).some(Boolean) &&
                sections.summary && (
                  <Card
                    style={{
                      marginTop:
                        35,
                      padding:
                        25,
                      textAlign:
                        "center",
                    }}
                  >
                    <h3>
                      Want the FAQ
                      Document?
                    </h3>

                    <TBtn
                      onClick={() => {
                        setPage(
                          "faq"
                        );

                        generateFaq();
                      }}
                    >
                      Yes, Generate
                      FAQ
                    </TBtn>
                  </Card>
                )}
            </div>
          </>
        )}

        {/* FAQ */}

        {page === "faq" && (
          <div
            style={{
              maxWidth: 850,
              margin:
                "30px auto",
              padding: 20,
            }}
          >
            <h2>
              Project FAQ
            </h2>

            <Card
              style={{
                padding: 25,
                marginTop: 20,
              }}
            >
              {faqText ? (
                <div className="prose">
                  {faqText}
                </div>
              ) : (
                <div>
                  Generating FAQ...
                  <Spin />
                </div>
              )}
            </Card>

            {!faqLoading &&
              faqText && (
                <div
                  style={{
                    marginTop:
                      20,
                    display:
                      "flex",
                    gap: 10,
                  }}
                >
                  <TBtn
                    onClick={() =>
                      downloadTxt(
                        `${rName.replace(
                          "/",
                          "_"
                        )}_faq.txt`,
                        faqText
                      )
                    }
                  >
                    Download FAQ
                  </TBtn>

                  <GBtn
                    onClick={() =>
                      setPage(
                        "home"
                      )
                    }
                  >
                    Return Home
                  </GBtn>
                </div>
              )}
          </div>
        )}

        {/* HISTORY */}

        {page ===
          "history" && (
          <>
            <Nav
              user={user}
              historyCount={
                history.length
              }
              onHistory={() => {}}
              onLogout={logout}
            />

            <div
              style={{
                maxWidth: 720,
                margin:
                  "30px auto",
                padding: 20,
              }}
            >
              <h2>
                Saved Analyses
              </h2>

              {history.length ===
              0 ? (
                <Card
                  style={{
                    padding: 30,
                    marginTop:
                      20,
                  }}
                >
                  No analyses yet.
                </Card>
              ) : (
                history.map(
                  (h) => (
                    <Card
                      key={h.id}
                      style={{
                        padding:
                          16,
                        marginTop:
                          12,
                      }}
                    >
                      <div
                        style={{
                          display:
                            "flex",
                          justifyContent:
                            "space-between",
                          alignItems:
                            "center",
                        }}
                      >
                        <div>
                          <strong>
                            {
                              h.name
                            }
                          </strong>

                          <p>
                            {h.url}
                          </p>

                          <small>
                            {
                              h.date
                            }
                          </small>
                        </div>

                        <div
                          style={{
                            display:
                              "flex",
                            gap: 8,
                          }}
                        >
                          <TBtn
                            onClick={() => {
                              setRepoUrl(
                                h.url
                              );

                              setRepoId(
                                h.id
                              );

                              setRepoName(
                                h.name
                              );

                              setSections(
                                {
                                  summary:
                                    "",
                                  beginner:
                                    "",
                                  advanced:
                                    "",
                                  interview:
                                    "",
                                }
                              );

                              setPage(
                                "results"
                              );

                              setActiveSection(
                                "summary"
                              );

                              // IMPORTANT FIX
                              generateSection(
                                "summary",
                                h.id
                              );
                            }}
                          >
                            View
                          </TBtn>

                          <GBtn
                            onClick={() =>
                              deleteHistory(
                                h.id
                              )
                            }
                          >
                            Delete
                          </GBtn>
                        </div>
                      </div>
                    </Card>
                  )
                )
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
