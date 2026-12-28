import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { remarkLineBreaks } from "@/lib/lineBreaks";
import { completePartialMarkdown } from "@/lib/reveal";

const REMARK_PLUGINS = [remarkGfm, remarkLineBreaks];

const COMPONENTS: Components = {
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  ),
  table: ({ children }) => (
    <div className="answer-table" tabIndex={0} role="region" aria-label="Table">
      <table>{children}</table>
    </div>
  ),
};

interface AnswerTextProps {
  content: string;
  streaming: boolean;
}

export function AnswerText({ content, streaming }: AnswerTextProps) {
  return (
    <div className={streaming ? "answer answer-typing" : "answer"}>
      <Markdown remarkPlugins={REMARK_PLUGINS} components={COMPONENTS} disallowedElements={["img"]}>
        {streaming ? completePartialMarkdown(content) : content}
      </Markdown>
    </div>
  );
}
