import { useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { advanceReveal } from "@/lib/reveal";
import type { Message } from "@/types";

const API_BASE = import.meta.env.VITE_API_URL ?? "";

interface Reply {
  received: string;
  complete: boolean;
  instant: boolean;
  controller: AbortController;
}

async function receiveReply(reply: Reply, message: string, previous: Message[]) {
  const history = previous.flatMap(({ role, content, failed }) =>
    content && !failed ? [{ role, content }] : []
  );
  const response = await fetch(`${API_BASE}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history }),
    signal: reply.controller.signal,
  });

  if (!response.ok || !response.body) {
    throw new Error(`Server error: ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (!line.startsWith("data: {")) continue;
      const event: { token?: string; error?: string } = JSON.parse(line.slice(6));
      if (event.error) throw new Error(event.error);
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
    let previousTime = performance.now();

    const revealFrame = (time: number) => {
      if (signal.aborted) return reject(signal.reason);

      const total = reply.received.length;
      const next = reply.instant ? total : advanceReveal(shown, total, time - previousTime);
      if (Math.floor(next) > Math.floor(shown)) onReveal(reply.received.slice(0, next));
      shown = next;
      previousTime = time;

      if (reply.complete && shown >= total) return resolve();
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
        receiveReply(reply, question, previous),
        revealReply(reply, (content) => updateReply({ content })),
      ]);
    } catch (error) {
      const stoppedByVisitor = reply.controller.signal.aborted;
      if (!stoppedByVisitor) {
        reply.controller.abort();
        console.error("[Proxy] stream error:", error);
        updateReply({ failed: true });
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
