export const SKILLS: Record<string, string[]> = {
  Languages: ["Python", "JavaScript", "TypeScript", "Dart", "SQL", "C", "C++"],
  Frontend: ["React.js", "Next.js", "Tailwind", "Flutter", "TypeScript"],
  Backend: ["Node.js", "Express.js", "NestJS", "Prisma", "FastAPI"],
  "AI / ML": [
    "LangChain",
    "OpenAI API",
    "Groq API",
    "RAG Pipelines",
    "ChromaDB",
    "FastEmbed",
    "Recommendation Systems",
  ],
  "AI workflow": ["Claude Code", "n8n", "Label Studio"],
  Databases: ["MongoDB", "Supabase", "Firebase", "PostgreSQL", "SQLite", "MySQL"],
  "Cloud & DevOps": ["AWS (S3, Lambda)", "Docker", "Git", "GitHub"],
};

export const EXPERIENCE = [
  {
    role: "Software Engineer",
    org: "oboda",
    period: "Aug 2026 – Present",
    desc: "Working across multiple enterprise clients, handling their requests directly and implementing solutions. Mainly TypeScript, React, Next.js, NestJS, Prisma, and the OpenAI API, with Claude Code for workflow.",
  },
  {
    role: "Full Stack Developer",
    org: "CINTERLabs",
    period: "Sep 2025 – May 2026 · Los Baños, Laguna",
    desc: "Built an offline-first Flutter wellness app for university constituents, with on-device YOLOv11 meal detection across 95+ food classes, a gamification system, and an admin event management system secured via Google OAuth and role-based JWT.",
  },
  {
    role: "Software Engineering Intern",
    org: "Moonchild Productions",
    period: "Jun – Jul 2025 · Motala, Sweden",
    desc: "Extended the Goanna rendering engine's CSS parser to support 5 comparison operators in production and eliminated a legacy vendor-prefixed dead codepath, working across a large C++ browser engine codebase.",
  },
  {
    role: "Full Stack Developer",
    org: "Stable Studio",
    period: "Nov 2024 – Mar 2025 · Hong Kong",
    desc: "Delivered full-stack internal web applications for paid client projects on a 3-person team, owning schema design and Next.js + Tailwind frontend implementation end to end.",
  },
];

export const PROJECTS = [
  {
    name: "Rubric",
    tagline: "AI-Powered Essay Feedback Platform",
    period: "May 2026",
    desc: "Full-stack platform (Next.js, FastAPI, Supabase, AWS S3/Lambda, Groq) automating rubric-based essay feedback, with an async PDF pipeline via S3 triggers, Lambda, and Llama 3.3 70B.",
  },
  {
    name: "Sinehan",
    tagline: "AI Movie Recommendation Web App",
    period: "Mar 2026",
    desc: "Grew to 30+ users with weekly personalized email digests via n8n. A 4-step AI pipeline interprets mood, generates title candidates via Groq, and enriches them with TMDb metadata.",
  },
  {
    name: "Proxy",
    tagline: "RAG-Powered Portfolio Chatbot",
    period: "Feb 2026",
    desc: "RAG pipeline using LangChain, ChromaDB, and a fully local FastEmbed model for markdown-aware retrieval, grounding GPT-OSS 120B answers with no embedding API cost.",
  },
];

const ENTRY_NAMES = [...EXPERIENCE.map(({ org }) => org), ...PROJECTS.map(({ name }) => name)];

export const findResumeEntry = (section: string) =>
  ENTRY_NAMES.find((entryName) => section.includes(entryName));
