import assert from "node:assert/strict";
import { findResumeEntry } from "../src/lib/resume.ts";

const sections: [string, string | undefined][] = [
  ["Work Experience › Software Engineer — oboda (current role)", "oboda"],
  ["OH WaW Wellness App — CINTERLabs › Key Features", "CINTERLabs"],
  ["Rubric — AI-Powered Essay Feedback Platform", "Rubric"],
  ["HealPH — Undergraduate Thesis", undefined],
  ["Technical Skills", undefined],
];
for (const [section, expected] of sections) {
  assert.equal(findResumeEntry(section), expected);
}

console.log("resume: all checks passed");
