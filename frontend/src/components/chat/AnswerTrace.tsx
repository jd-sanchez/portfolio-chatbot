import type { CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { findResumeEntry } from "@/lib/resume";
import { cn } from "@/lib/utils";
import type { Source, Trace } from "@/types";

const MS_PER_SECOND = 1000;
const DRAW_STAGGER_MS = 35;

const formatDuration = (milliseconds: number) =>
  milliseconds < MS_PER_SECOND
    ? `${milliseconds} ms`
    : `${(milliseconds / MS_PER_SECOND).toFixed(1)} s`;

function Timings({ search_ms, first_token_ms, total_ms }: Trace) {
  if (search_ms === undefined) return null;

  const steps = [{ label: "Search", duration: search_ms, fill: "bg-ink" }];
  if (first_token_ms !== undefined) {
    steps.push({ label: "Wait", duration: first_token_ms - search_ms, fill: "bg-ink/30" });
    if (total_ms !== undefined) {
      steps.push({ label: "Write", duration: total_ms - first_token_ms, fill: "bg-accent" });
    }
  }

  return (
    <>
      <div aria-hidden className="draw-in mt-4 flex h-3 gap-[3px]">
        {steps.map(({ label, duration, fill }) => (
          <span key={label} className={cn("min-w-[3px] basis-0", fill)} style={{ flexGrow: duration }} />
        ))}
      </div>
      <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs leading-relaxed">
        {steps.map(({ label, duration, fill }) => (
          <div key={label} className="flex items-center gap-2">
            <span aria-hidden className={cn("h-2 w-2", fill)} />
            <dt className="text-ink-muted">{label}</dt>
            <dd>{formatDuration(duration)}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function ReplySummary({ model, used_backup, total_ms }: Trace) {
  if (!model) return <p>No reply came back.</p>;
  return (
    <p>
      Answered by <span className="font-display">{model.split("/").pop()}</span>
      {total_ms !== undefined && ` in ${formatDuration(total_ms)}`}
      {used_backup && ". This is the backup, used because the main model was unavailable"}.
    </p>
  );
}

interface SourceEntryProps {
  source: Source;
  position: number;
  onShowInResume: (entryName: string) => void;
}

function SourceEntry({ source, position, onShowInResume }: SourceEntryProps) {
  const { document, section, text, similarity, related } = source;
  const resumeEntry = findResumeEntry(section);

  return (
    <li>
      <details className="disclosure">
        <summary className="focus-brutal relative flex cursor-pointer list-none items-start gap-4 border-b border-ink/30 py-3">
          <span className="min-w-0 flex-1">
            <span className="disclosure-title block break-words">{section}</span>
            <span className="block text-xs leading-relaxed text-ink-muted">
              {document}
              {related && ", added because it belongs with a match above"}
            </span>
          </span>
          <span>
            <span className="sr-only">Similarity </span>
            {similarity.toFixed(2)}
          </span>
          <span
            aria-hidden
            className="draw-in absolute -bottom-px left-0 h-[3px] bg-ink"
            style={
              {
                width: `${similarity * 100}%`,
                "--draw-delay": `${position * DRAW_STAGGER_MS}ms`,
              } as CSSProperties
            }
          />
        </summary>
        <div className="reveal-content">
          <p className="whitespace-pre-wrap break-words bg-paper-alt p-4 text-xs leading-relaxed">
            {text}
          </p>
          {resumeEntry && (
            <Button variant="text" size="text" onClick={() => onShowInResume(resumeEntry)}>
              Show in resume
            </Button>
          )}
        </div>
      </details>
    </li>
  );
}

interface AnswerTraceProps {
  trace: Trace;
  onShowInResume: (entryName: string) => void;
}

export function AnswerTrace({ trace, onShowInResume }: AnswerTraceProps) {
  const { sources = [] } = trace;

  return (
    <div className="mt-2 border-t-3 border-ink pt-4 text-sm">
      <ReplySummary {...trace} />
      <Timings {...trace} />

      <h3 className="mt-8 font-display text-base leading-tight">Sections given to the model</h3>
      <p className="mt-1 text-xs leading-relaxed text-ink-muted">
        Scores show similarity to this question and any just before it, up to 1. The model also
        sees the names of all other sections.
      </p>
      <ol className="mt-2">
        {sources.map((source, index) => (
          <SourceEntry
            key={source.text}
            source={source}
            position={index}
            onShowInResume={onShowInResume}
          />
        ))}
      </ol>
    </div>
  );
}
