import { memo, useId, useRef, useState } from "react";
import type { Message } from "@/types";
import { AnswerText } from "./AnswerText";
import { AnswerTrace } from "./AnswerTrace";
import { BlinkCursor } from "@/components/BlinkCursor";
import { Button } from "@/components/ui/button";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/motion";

const COPIED_LABEL_MS = 1600;

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), COPIED_LABEL_MS);
    } catch (error) {
      console.error("[Proxy] copy failed:", error);
    }
  };

  return (
    <Button variant="text" size="text" onClick={copy}>
      <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
    </Button>
  );
}

interface MessageBubbleProps {
  message: Message;
  onRetry?: () => void;
  onShowFull?: () => void;
  onShowInResume: (entryName: string) => void;
}

function MessageBubble({ message, onRetry, onShowFull, onShowInResume }: MessageBubbleProps) {
  const { role, content, streaming = false, failure, trace } = message;
  const isUser = role === "user";
  const ref = useRef<HTMLDivElement>(null);
  const [traceOpen, setTraceOpen] = useState(false);
  const traceId = useId();

  useGSAP(
    () => {
      if (prefersReducedMotion() || !ref.current) return;
      gsap.from(ref.current, {
        y: 12,
        autoAlpha: 0,
        duration: 0.25,
        ease: "power4.out",
      });
    },
    { scope: ref }
  );

  if (isUser) {
    return (
      <div ref={ref} className="mt-14 first:mt-0">
        <h2 className="w-fit max-w-full px-5 py-3 text-base leading-relaxed whitespace-pre-wrap break-words border-3 border-ink brutal-shadow-sm bg-accent text-accent-ink">
          <span className="sr-only">You asked: </span>
          {content}
        </h2>
      </div>
    );
  }

  const searching = streaming && !content;
  const stoppedEarly = !streaming && !content && !failure;

  return (
    <div ref={ref} className="mt-8">
      {searching && (
        <p role="status" className="font-mono text-sm text-ink-muted">
          Searching Jerico's files
          <BlinkCursor />
        </p>
      )}

      {content && (
        <div onClick={streaming ? onShowFull : undefined}>
          <AnswerText content={content} streaming={streaming} />
        </div>
      )}

      {stoppedEarly && <p className="text-sm text-ink-muted">Stopped before an answer came back.</p>}

      {failure && (
        <p role="alert" className="mt-4 text-sm">
          {failure}
        </p>
      )}

      <div key={String(streaming)} className="fade-in mt-2 flex min-h-11 items-center gap-4">
        {streaming && content && (
          <Button variant="text" size="text" onClick={onShowFull}>
            Show all
          </Button>
        )}
        {!streaming && content && <CopyButton text={content} />}
        {!streaming && trace && (
          <Button
            variant="text"
            size="text"
            className="toggle-mark"
            aria-expanded={traceOpen}
            aria-controls={traceId}
            onClick={() => setTraceOpen(!traceOpen)}
          >
            How I found this
          </Button>
        )}
        {!streaming && onRetry && (failure || stoppedEarly) && (
          <Button variant="outline" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>

      {!streaming && trace && (
        <div id={traceId} className="reveal" data-open={traceOpen}>
          <div className="reveal-content">
            <AnswerTrace trace={trace} onShowInResume={onShowInResume} />
          </div>
        </div>
      )}
    </div>
  );
}

export default memo(
  MessageBubble,
  (before, after) =>
    before.message === after.message && Boolean(before.onRetry) === Boolean(after.onRetry)
);
