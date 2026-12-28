import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { ResumeSidebar } from "@/components/layout/ResumeSidebar";
import ChatWindow from "@/components/chat/ChatWindow";
import InputBar from "@/components/chat/InputBar";
import { useTheme } from "@/hooks/useTheme";
import { useChatStream } from "@/hooks/useChatStream";
import type { FoundEntry } from "@/types";

// Matches the lg breakpoint, where the resume is always on screen.
const RESUME_VISIBLE_QUERY = "(min-width: 1024px)";

export default function App() {
  const { dark, toggleTheme } = useTheme();
  const {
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
  } = useChatStream();
  const [showResume, setShowResume] = useState(false);
  const [foundEntry, setFoundEntry] = useState<FoundEntry | null>(null);

  const showInResume = (name: string) => {
    setFoundEntry({ name });
    if (!window.matchMedia(RESUME_VISIBLE_QUERY).matches) setShowResume(true);
  };

  const changeResumeOpen = (open: boolean) => {
    setShowResume(open);
    if (!open) setFoundEntry(null);
  };

  return (
    <div className="h-dvh flex overflow-hidden">
      <ResumeSidebar
        foundEntry={foundEntry}
        open={showResume}
        onOpenChange={changeResumeOpen}
      />

      <div className="flex flex-col flex-1 min-w-0">
        <Header
          dark={dark}
          onToggleTheme={toggleTheme}
          hasMessages={messages.length > 0}
          streaming={streaming}
          onNewChat={newChat}
          onOpenResume={() => setShowResume(true)}
        />

        <ChatWindow
          messages={messages}
          streaming={streaming}
          onSuggestedQuestion={askSuggested}
          onRetry={retry}
          onShowFull={showFullReply}
          onShowInResume={showInResume}
        />

        <InputBar
          value={input}
          onChange={setInput}
          onSubmit={() => sendMessage(input)}
          onStop={stop}
          streaming={streaming}
        />
      </div>
    </div>
  );
}
