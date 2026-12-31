import assert from "node:assert/strict";
import {
  DEFAULT_RESUME_WIDTH,
  MAX_RESUME_WIDTH,
  MIN_RESUME_WIDTH,
  fitResumeWidth,
  narrowResume,
  widenResume,
} from "../src/lib/resumeWidth.ts";

assert.equal(fitResumeWidth(300), 300);
assert.equal(fitResumeWidth(200), MIN_RESUME_WIDTH, "stays readable");
assert.equal(fitResumeWidth(40), 0, "hides near the edge");
assert.equal(fitResumeWidth(-5), 0);
assert.equal(fitResumeWidth(2000), MAX_RESUME_WIDTH);
assert.equal(fitResumeWidth(Number("broken")), DEFAULT_RESUME_WIDTH, "ignores a bad saved width");
assert.equal(narrowResume(MIN_RESUME_WIDTH), 0, "keyboard can hide it");
assert.equal(widenResume(0), MIN_RESUME_WIDTH, "keyboard can bring it back");

console.log("resumeWidth: all checks passed");
