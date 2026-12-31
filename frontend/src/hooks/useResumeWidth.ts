import { useEffect, useState } from "react";
import { DEFAULT_RESUME_WIDTH, fitResumeWidth } from "@/lib/resumeWidth";

const STORAGE_KEY = "resume-width";

/** Desktop resume width in pixels, persisted to localStorage. 0 means hidden. */
export function useResumeWidth() {
  const [resumeWidth, setResumeWidth] = useState(() =>
    fitResumeWidth(Number(localStorage.getItem(STORAGE_KEY) ?? DEFAULT_RESUME_WIDTH))
  );

  useEffect(() => localStorage.setItem(STORAGE_KEY, String(resumeWidth)), [resumeWidth]);

  return { resumeWidth, setResumeWidth };
}
