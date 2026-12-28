import type { ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";

import { Sheet, SheetContent } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { CloseIcon, DownloadIcon } from "@/components/icons";

interface ResumeSidebarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SKILLS: Record<string, string[]> = {
  Languages: ["Python", "JavaScript", "TypeScript", "Dart", "SQL", "C", "C++"],
  Frontend: ["React.js", "Next.js", "Tailwind", "Flutter", "TypeScript"],
  Backend: ["Node.js", "Express.js", "FastAPI"],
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

const EXPERIENCE = [
  {
    role: "Software Engineer",
    org: "oboda",
    period: "Aug 2026 – Present",
    desc: "Working across multiple enterprise clients, handling their requests directly and implementing solutions, including work that has sped up queries.",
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

const PROJECTS = [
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

interface ResumeEntryProps {
  title: string;
  subtitle: string;
  period: string;
  desc: string;
  defaultOpen?: boolean;
}

function ResumeEntry({ title, subtitle, period, desc, defaultOpen }: ResumeEntryProps) {
  return (
    <details open={defaultOpen} className="resume-entry border-b border-ink/30 text-sm">
      <summary className="focus-brutal flex cursor-pointer list-none justify-between gap-3 py-3">
        <span>
          <span className="resume-entry-title block font-display">{title}</span>
          <span className="block">{subtitle}</span>
          <span className="block text-xs leading-relaxed text-ink-muted">{period}</span>
        </span>
      </summary>
      <p className="pb-4 text-ink-muted">{desc}</p>
    </details>
  );
}

function ResumeSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-7">
      <h3 className="border-b-3 border-ink pb-2 font-display text-base leading-tight">{title}</h3>
      {children}
    </section>
  );
}

function ResumeBody() {
  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="px-6 pb-7 pt-5 text-sm">
        <p>Full Stack · AI / ML · Automation</p>

        <ResumeSection title="Experience">
          {EXPERIENCE.map(({ role, org, period, desc }, index) => (
            <ResumeEntry
              key={org}
              title={role}
              subtitle={org}
              period={period}
              desc={desc}
              defaultOpen={index === 0}
            />
          ))}
        </ResumeSection>

        <ResumeSection title="Projects">
          {PROJECTS.map(({ name, tagline, period, desc }) => (
            <ResumeEntry key={name} title={name} subtitle={tagline} period={period} desc={desc} />
          ))}
        </ResumeSection>

        <ResumeSection title="Skills">
          <dl>
            {Object.entries(SKILLS).map(([category, items]) => (
              <div key={category} className="flex gap-3 border-b border-ink/30 py-2">
                <dt className="w-24 shrink-0 text-ink-muted">{category}</dt>
                <dd>{items.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </ResumeSection>

        <ResumeSection title="Education">
          <div className="border-b border-ink/30 py-3">
            <p className="font-display">B.S. Computer Science</p>
            <p>University of the Philippines Los Baños</p>
            <p className="text-xs leading-relaxed text-ink-muted">Graduated July 2026</p>
            <p className="mt-1.5 text-ink-muted">
              Relevant coursework: Software Engineering, Artificial Intelligence, Database
              Systems, Operating Systems
            </p>
          </div>
        </ResumeSection>
      </div>
    </ScrollArea>
  );
}

interface ResumeHeaderProps {
  TitleTag: "h2" | typeof DialogPrimitive.Title;
  closeButton?: ReactNode;
}

function ResumeHeader({ TitleTag, closeButton }: ResumeHeaderProps) {
  return (
    <div className="flex shrink-0 items-start justify-between gap-4 border-b-3 border-ink px-6 pb-5 pt-6 text-sm">
      <div>
        <TitleTag className="mb-3.5 font-display text-3xl leading-none tracking-tight">
          Jerico Dane Sanchez
        </TitleTag>
        <p>Full Stack Developer</p>
        <p className="text-ink-muted">Pateros, Metro Manila</p>
        <a
          href="mailto:sanchezjericodane@gmail.com"
          className="focus-brutal mt-2.5 inline-block underline decoration-2 underline-offset-4 hover:bg-paper-alt"
        >
          sanchezjericodane@gmail.com
        </a>
      </div>
      {closeButton}
    </div>
  );
}

function ResumeFooter() {
  return (
    <div className="flex shrink-0 gap-3 border-t-3 border-ink px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
      <Button asChild variant="outline" className="flex-1">
        <a href="/resume.pdf" target="_blank" rel="noopener noreferrer">
          View resume
        </a>
      </Button>
      <Button asChild variant="outline" size="icon">
        <a href="/resume.pdf" download aria-label="Download resume">
          <DownloadIcon className="h-5 w-5" aria-hidden />
        </a>
      </Button>
    </div>
  );
}

export function ResumeSidebar({ open, onOpenChange }: ResumeSidebarProps) {
  return (
    <>
      <aside
        aria-label="Resume"
        className="hidden w-[352px] shrink-0 flex-col border-r-3 border-ink bg-paper lg:flex"
      >
        <ResumeHeader TitleTag="h2" />
        <ResumeBody />
        <ResumeFooter />
      </aside>

      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="left" className="w-full sm:w-[352px] lg:hidden">
          <DialogPrimitive.Description className="sr-only">
            Resume, skills, and work history for Jerico Dane Sanchez.
          </DialogPrimitive.Description>
          <ResumeHeader
            TitleTag={DialogPrimitive.Title}
            closeButton={
              <Button
                variant="flat"
                size="icon"
                onClick={() => onOpenChange(false)}
                aria-label="Close resume"
              >
                <CloseIcon className="h-5 w-5" aria-hidden />
              </Button>
            }
          />
          <ResumeBody />
          <ResumeFooter />
        </SheetContent>
      </Sheet>
    </>
  );
}
