import assert from "node:assert/strict";
import { advanceReveal, wholeLines } from "../src/lib/reveal.ts";

const secondsToReveal = (total: number) => {
  let shown = 0;
  let frames = 0;
  while (shown < total) {
    shown = advanceReveal(shown, total, 1000 / 60);
    frames += 1;
  }
  return frames / 60;
};

assert.ok(secondsToReveal(200) > 1, "short answers are paced, not instant");
assert.ok(secondsToReveal(20_000) <= 5, "long answers finish within 5 seconds");
assert.equal(advanceReveal(95, 100, 60_000), 100, "never overshoots the received text");

const answer = "Knows **Python**.\n\n| Name |\n|---|\n| Docker |\nBye";
const [headerStart, rowStart] = [answer.indexOf("| Name"), answer.indexOf("| Docker")];
assert.equal(wholeLines(answer, 0.5, false), "Knows **Python**.", "a line shows whole once it starts");
assert.ok(wholeLines(answer, headerStart, false).endsWith("| Name |\n|---|"), "a header brings its divider");
assert.ok(wholeLines(answer, rowStart, false).endsWith("| Docker |"));
assert.ok(wholeLines(answer, answer.length, false).endsWith("| Docker |"), "an unfinished line waits");
assert.equal(wholeLines(answer, answer.length, true), answer);
assert.equal(wholeLines("One line", 0, false), "");

console.log("reveal: all checks passed");
