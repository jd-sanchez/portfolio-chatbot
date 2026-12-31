const MIN_CHARS_PER_SECOND = 180;
const MAX_REVEAL_SECONDS = 4;

/** Groq delivers whole answers almost at once, so text is revealed at a gentle
 *  pace, speeding up for long answers to stay under MAX_REVEAL_SECONDS. */
export function advanceReveal(shown: number, total: number, elapsedMs: number) {
  const charsPerSecond = Math.max(MIN_CHARS_PER_SECOND, total / MAX_REVEAL_SECONDS);
  return Math.min(total, shown + (charsPerSecond * elapsedMs) / 1000);
}

const TABLE_DIVIDER = /^\n[ \t|:-]+(?=\n|$)/;

/** Shows a line in full once its first character is due. A table header brings
 *  its divider along, since without it the header shows as raw markdown. */
export function wholeLines(text: string, shown: number, complete: boolean) {
  const lineEnd = text.indexOf("\n", shown);
  if (lineEnd === -1) return complete ? text : text.slice(0, Math.max(0, text.lastIndexOf("\n")));

  const divider = text.slice(lineEnd).match(TABLE_DIVIDER)?.[0] ?? "";
  return text.slice(0, lineEnd) + divider;
}
