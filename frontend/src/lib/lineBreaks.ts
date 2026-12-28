interface MarkdownNode {
  type: string;
  value?: string;
  children?: MarkdownNode[];
}

const LINE_BREAK_TAG = /^<br\s*\/?>$/i;

const convertLineBreaks = (node: MarkdownNode): MarkdownNode =>
  node.type === "html" && LINE_BREAK_TAG.test(node.value ?? "")
    ? { type: "break" }
    : { ...node, ...(node.children && { children: node.children.map(convertLineBreaks) }) };

/** Models write <br> inside table cells, which would otherwise show up as text. */
export const remarkLineBreaks = () => convertLineBreaks;
