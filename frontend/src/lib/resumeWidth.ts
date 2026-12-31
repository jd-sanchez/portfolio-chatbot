export const DEFAULT_RESUME_WIDTH = 352;
export const MIN_RESUME_WIDTH = 240;
export const MAX_RESUME_WIDTH = 480;
const HIDE_BELOW_WIDTH = 160;
const KEYBOARD_STEP = 16;

/** Keeps the resume readable, or hides it (0) when dragged close to the edge. */
export function fitResumeWidth(width: number) {
  if (Number.isNaN(width)) return DEFAULT_RESUME_WIDTH;
  if (width < HIDE_BELOW_WIDTH) return 0;
  return Math.min(MAX_RESUME_WIDTH, Math.max(MIN_RESUME_WIDTH, Math.round(width)));
}

export function narrowResume(width: number) {
  return width <= MIN_RESUME_WIDTH ? 0 : fitResumeWidth(width - KEYBOARD_STEP);
}

export function widenResume(width: number) {
  return width === 0 ? MIN_RESUME_WIDTH : fitResumeWidth(width + KEYBOARD_STEP);
}
