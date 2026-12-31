import type { KeyboardEvent, PointerEvent } from "react";
import {
  DEFAULT_RESUME_WIDTH,
  MAX_RESUME_WIDTH,
  fitResumeWidth,
  narrowResume,
  widenResume,
} from "@/lib/resumeWidth";

interface ResumeDividerProps {
  width: number;
  onWidthChange: (width: number) => void;
}

export function ResumeDivider({ width, onWidthChange }: ResumeDividerProps) {
  const startDrag = (event: PointerEvent<HTMLDivElement>) =>
    event.currentTarget.setPointerCapture(event.pointerId);

  // The resume starts at the window's left edge, so the pointer's x is its width.
  const drag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      onWidthChange(fitResumeWidth(event.clientX));
    }
  };

  const resizeWithKeyboard = (event: KeyboardEvent) => {
    const widthByKey: Record<string, number> = {
      ArrowLeft: narrowResume(width),
      ArrowRight: widenResume(width),
      Enter: width === 0 ? DEFAULT_RESUME_WIDTH : 0,
    };
    if (!(event.key in widthByKey)) return;
    event.preventDefault();
    onWidthChange(widthByKey[event.key]);
  };

  return (
    <div
      role="separator"
      aria-label="Resize resume"
      aria-orientation="vertical"
      aria-valuenow={width}
      aria-valuemin={0}
      aria-valuemax={MAX_RESUME_WIDTH}
      aria-valuetext={width === 0 ? "Hidden" : `${width} pixels`}
      tabIndex={0}
      title="Drag to resize, double-click to reset"
      onPointerDown={startDrag}
      onPointerMove={drag}
      onDoubleClick={() => onWidthChange(DEFAULT_RESUME_WIDTH)}
      onKeyDown={resizeWithKeyboard}
      className="focus-brutal relative z-10 hidden w-[3px] shrink-0 cursor-col-resize touch-none select-none bg-ink transition-colors before:absolute before:inset-y-0 before:-inset-x-2 before:content-[''] hover:bg-accent active:bg-accent lg:block"
    />
  );
}
