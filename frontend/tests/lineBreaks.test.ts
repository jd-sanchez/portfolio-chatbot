import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { remarkLineBreaks } from "../src/lib/lineBreaks.ts";

const render = (markdown: string) =>
  renderToStaticMarkup(
    createElement(Markdown, { remarkPlugins: [remarkGfm, remarkLineBreaks] }, markdown)
  );

assert.match(render("| Work |\n|---|\n| one<br>two<BR />three |"), /<td>one<br\/>\s*two<br\/>\s*three<\/td>/);
assert.doesNotMatch(render("Hello <script>alert(1)</script>"), /<script>/, "other HTML stays escaped");

console.log("lineBreaks: all checks passed");
