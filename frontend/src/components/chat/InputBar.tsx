import { useRef, useEffect, KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

// Keep in step with MAX_MESSAGE_CHARS in backend/main.py.
const MAX_QUESTION_LENGTH = 2000;

interface InputBarProps {
  value: string;
  onChange: (val: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  streaming: boolean;
}

export default function InputBar({ value, onChange, onSubmit, onStop, streaming }: InputBarProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!streaming && value.trim()) onSubmit();
    }
  };

  return (
    <div className="shrink-0 border-t-3 border-ink bg-paper pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
      <div className="chat-column">
        <div className="flex items-end gap-3 border-3 border-ink bg-paper py-2 pl-4 pr-2 brutal-shadow-sm focus-within:bg-paper-alt">
          <Textarea
            ref={textareaRef}
            rows={1}
            maxLength={MAX_QUESTION_LENGTH}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="Your question"
            placeholder="Enter query_"
            className="self-center"
          />
          <Button
            onClick={streaming ? onStop : onSubmit}
            disabled={!streaming && !value.trim()}
            variant={streaming ? "flat" : "default"}
          >
            {streaming ? "Stop" : "Send"}
          </Button>
        </div>
        {value.length >= MAX_QUESTION_LENGTH && (
          <p role="status" className="mt-3 text-sm">
            Questions can be up to {MAX_QUESTION_LENGTH.toLocaleString()} characters.
          </p>
        )}
      </div>
    </div>
  );
}
