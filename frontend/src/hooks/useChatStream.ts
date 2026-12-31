import { useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { advanceReveal, wholeLines } from "@/lib/reveal";
import type { Message, Trace } from "@/types";

const API_BASE = import.meta.env.VITE_API_URL ?? "";
const TOO_MANY_REQUESTS = 429;
const DEFAULT_FAILURE = "Something went wrong and the answer couldn't be finished.";

class QuestionLimitError extends Error {}

interface Reply {
  received: string;
  complete: boolean;
  instant: boolean;
  controller: AbortController;
}

async function receiveReply(
  reply: Reply,
  message: string,
  previous: Message[],
  onTrace: (trace: Trace) => void
) {
  const history = previous.flatMap(({ role, content, failure }) =>
    content && !failure ? [{ role, content }] : []
  );
  const response = await fetch(`${API_BASE}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history }),
    signal: reply.controller.signal,
  });

  if (response.status === TOO_MANY_REQUESTS) {
    const { detail }: { detail: string } = await response.json();
    throw new QuestionLimitError(detail);
  }
  if (!response.ok || !response.body) {
    throw new Error(`Server error: ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let trace: Trace = {};

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (!line.startsWith("data: {")) continue;
      const event: { token?: string; error?: string; trace?: Trace } = JSON.parse(line.slice(6));
      if (event.error) throw new Error(event.error);
      if (event.trace) {
        trace = { ...trace, ...event.trace };
        onTrace(trace);
      }
      reply.received += event.token ?? "";
    }
  }

  if (!reply.received) throw new Error("The reply was empty");
  reply.complete = true;
}

function revealReply(reply: Reply, onReveal: (text: string) => void) {
  const { signal } = reply.controller;

  return new Promise<void>((resolve, reject) => {
    let shown = 0;
    let visibleText = "";
    let previousTime = performance.now();

    const revealFrame = (time: number) => {
      if (signal.aborted) return reject(signal.reason);

      const total = reply.received.length;
      const next = reply.instant ? total : advanceReveal(shown, total, time - previousTime);
      const nextText = wholeLines(reply.received, next, reply.complete);
      if (nextText.length > visibleText.length) {
        visibleText = nextText;
        onReveal(visibleText);
      }
      shown = next;
      previousTime = time;

      if (reply.complete && visibleText.length >= total) return resolve();
      requestAnimationFrame(revealFrame);
    };
    requestAnimationFrame(revealFrame);
  });
}

export function useChatStream() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const activeReply = useRef<Reply | null>(null);

  const updateReply = (changes: Partial<Message>) =>
    setMessages((current) => [
      ...current.slice(0, -1),
      { ...current[current.length - 1], ...changes },
    ]);

  const ask = async (question: string, previous: Message[]) => {
    const reply: Reply = {
      received: "",
      complete: false,
      instant: prefersReducedMotion(),
      controller: new AbortController(),
    };
    activeReply.current = reply;
    setStreaming(true);
    setMessages([
      ...previous,
      { role: "user", content: question },
      { role: "assistant", content: "", streaming: true },
    ]);

    try {
      await Promise.all([
        receiveReply(reply, question, previous, (trace) => updateReply({ trace })),
        revealReply(reply, (content) => updateReply({ content })),
      ]);
    } catch (error) {
      const stoppedByVisitor = reply.controller.signal.aborted;
      if (!stoppedByVisitor) {
        reply.controller.abort();
        console.error("[Proxy] stream error:", error);
        updateReply({
          failure: error instanceof QuestionLimitError ? error.message : DEFAULT_FAILURE,
        });
      }
    } finally {
      updateReply({ streaming: false });
      setStreaming(false);
    }
  };

  const sendMessage = (text: string) => {
    const question = text.trim();
    if (!question || streaming) return;
    setInput("");
    ask(question, messages);
  };

  const askSuggested = (question: string) => {
    if (!streaming) ask(question, messages);
  };

  const retry = () => {
    const question = messages[messages.length - 2];
    if (question && !streaming) ask(question.content, messages.slice(0, -2));
  };

  const stop = () => activeReply.current?.controller.abort();

  const showFullReply = () => {
    if (activeReply.current) activeReply.current.instant = true;
  };

  const newChat = () => {
    setMessages([]);
    setInput("");
  };

  return {
    messages,
    input,
    setInput,
    streaming,
    sendMessage,
    askSuggested,
    retry,
    stop,
    showFullReply,
    newChat,
  };
}
