import type { ComponentType, SVGProps } from "react";
import { cn } from "@/lib/utils";

export interface SuggestedQuestion {
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  text: string;
}

interface QuestionButtonProps {
  question: SuggestedQuestion;
  onSelect: (question: string) => void;
  showLabel?: boolean;
  className?: string;
}

export function QuestionButton({
  question: { Icon, label, text },
  onSelect,
  showLabel = false,
  className,
}: QuestionButtonProps) {
  return (
    <button
      onClick={() => onSelect(text)}
      className={cn(
        "brutal-press focus-brutal flex min-h-11 w-full items-center gap-3.5 border-3 border-ink bg-paper px-4 py-2 text-left text-sm brutal-shadow-sm hover:bg-paper-alt",
        showLabel && "sm:items-start sm:py-3.5",
        className
      )}
    >
      <Icon className="h-5 w-5 shrink-0" aria-hidden />
      <span>
        {showLabel && <span className="hidden font-display sm:block">{label}</span>}
        <span className={showLabel ? "sm:text-ink-muted" : undefined}>{text}</span>
      </span>
    </button>
  );
}
