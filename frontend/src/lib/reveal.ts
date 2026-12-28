const MIN_CHARS_PER_SECOND = 90;
const MAX_REVEAL_SECONDS = 7;

/** Groq delivers whole answers almost at once, so text is revealed at reading
 *  pace, speeding up for long answers to stay under MAX_REVEAL_SECONDS. */
export function advanceReveal(shown: number, total: number, elapsedMs: number) {
  const charsPerSecond = Math.max(MIN_CHARS_PER_SECOND, total / MAX_REVEAL_SECONDS);
  return Math.min(total, shown + (charsPerSecond * elapsedMs) / 1000);
}

const countOf = (text: string, marker: string) => text.split(marker).length - 1;

/** Closes or hides half-typed markdown so raw markers never flash on screen. */
export function completePartialMarkdown(text: string) {
  const insideCodeBlock = countOf(text, "```") % 2 === 1;
  if (insideCodeBlock) return text;

  let result = text
    .replace(/\n[ \t]*(?:[-*+#>=]+|\d+\.)[ \t]*$/, "")
    .replace(/\[([^\]\n]*)(?:\](?:\([^)\n]*)?)?$/, "$1");

  if (countOf(result, "**") % 2 === 1) {
    result = result.endsWith("**") ? result.slice(0, -2) : `${result.replace(/\*$/, "")}**`;
  }
  if (countOf(result, "`") % 2 === 1) {
    result = result.endsWith("`") ? result.slice(0, -1) : `${result}\``;
  }
  return result;
}
