import assert from "node:assert/strict";
import { advanceReveal, completePartialMarkdown } from "../src/lib/reveal.ts";

const secondsToReveal = (total: number) => {
  let shown = 0;
  let frames = 0;
  while (shown < total) {
    shown = advanceReveal(shown, total, 1000 / 60);
    frames += 1;
  }
  return frames / 60;
};

assert.ok(secondsToReveal(200) > 1.5, "short answers are paced, not instant");
assert.ok(secondsToReveal(20_000) <= 8, "long answers finish within 8 seconds");
assert.equal(advanceReveal(95, 100, 60_000), 100, "never overshoots the received text");

const partials: [string, string][] = [
  ["Knows **Mongo", "Knows **Mongo**"],
  ["Knows **", "Knows "],
  ["Knows **MongoDB**", "Knows **MongoDB**"],
  ["Knows **MongoDB*", "Knows **MongoDB**"],
  ["Uses `Fast", "Uses `Fast`"],
  ["See [his site](https://exa", "See his site"],
  ["Skills:\n-", "Skills:"],
  ["Skills:\n- Python", "Skills:\n- Python"],
  ["```py\na = 2 ** 3", "```py\na = 2 ** 3"],
];
for (const [partial, expected] of partials) {
  assert.equal(completePartialMarkdown(partial), expected);
}

console.log("reveal: all checks passed");
