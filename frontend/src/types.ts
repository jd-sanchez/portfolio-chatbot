export interface Source {
  document: string;
  section: string;
  text: string;
  similarity: number;
  /** Added because it belongs with a close match, not for its own score. */
  related: boolean;
}

/** How an answer was made. Fields arrive as the backend reaches each step. */
export interface Trace {
  sources?: Source[];
  search_ms?: number;
  model?: string;
  used_backup?: boolean;
  first_token_ms?: number;
  total_ms?: number;
}

export interface Message {
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
  failure?: string;
  trace?: Trace;
}

/** A new object for every request, so asking for the same entry twice still works. */
export interface FoundEntry {
  name: string;
}
