import { useEffect, useRef, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";

import { Sheet, SheetContent } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { CloseIcon } from "@/components/icons";
import { prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { EXPERIENCE, PROJECTS, SKILLS } from "@/lib/resume";
import type { FoundEntry } from "@/types";

interface ResumeSidebarProps {
  foundEntry: FoundEntry | null;
  /** Desktop width in pixels; 0 hides it. */
  width: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ResumeEntryProps {
  title: string;
  subtitle: string;
  period: string;
  desc: string;
  defaultOpen?: boolean;
  found: FoundEntry | null;
}

function ResumeEntry({ title, subtitle, period, desc, defaultOpen, found }: ResumeEntryProps) {
  const entryRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const entry = entryRef.current;
    if (!found || !entry) return;

    entry.open = true;
    entry.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
    entry.classList.add("entry-found");
    return () => entry.classList.remove("entry-found");
  }, [found]);

  return (
    <details
      ref={entryRef}
      open={defaultOpen}
      className="disclosure scroll-mt-5 border-b border-ink/30 text-sm"
    >
      <summary className="focus-brutal flex cursor-pointer list-none justify-between gap-3 py-3">
        <span>
          <span className="disclosure-title block font-display">{title}</span>
          <span className="block">{subtitle}</span>
          <span className="block text-xs leading-relaxed text-ink-muted">{period}</span>
        </span>
      </summary>
      <div className="reveal-content">
        <p className="pb-4 text-ink-muted">{desc}</p>
      </div>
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

function ResumeBody({ foundEntry }: Pick<ResumeSidebarProps, "foundEntry">) {
  const foundWhen = (entryName: string) => (foundEntry?.name === entryName ? foundEntry : null);

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="px-6 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-5 text-sm">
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
              found={foundWhen(org)}
            />
          ))}
        </ResumeSection>

        <ResumeSection title="Projects">
          {PROJECTS.map(({ name, tagline, period, desc }) => (
            <ResumeEntry
              key={name}
              title={name}
              subtitle={tagline}
              period={period}
              desc={desc}
              found={foundWhen(name)}
            />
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
        <p>Software Engineer</p>
        <p className="text-ink-muted">Pateros, Metro Manila</p>
        <a
          href="mailto:sanchezjericodane@gmail.com"
          className="focus-brutal mt-2.5 inline-block break-all underline decoration-2 underline-offset-4 hover:bg-paper-alt"
        >
          sanchezjericodane@gmail.com
        </a>
      </div>
      {closeButton}
    </div>
  );
}

export function ResumeSidebar({ foundEntry, width, open, onOpenChange }: ResumeSidebarProps) {
  return (
    <>
      <aside
        aria-label="Resume"
        style={{ width }}
        className={cn("hidden shrink-0 flex-col bg-paper", width > 0 && "lg:flex")}
      >
        <ResumeHeader TitleTag="h2" />
        <ResumeBody foundEntry={foundEntry} />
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
          <ResumeBody foundEntry={foundEntry} />
        </SheetContent>
      </Sheet>
    </>
  );
}
