import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { ResumeDivider } from "@/components/layout/ResumeDivider";
import { ResumeSidebar } from "@/components/layout/ResumeSidebar";
import ChatWindow from "@/components/chat/ChatWindow";
import InputBar from "@/components/chat/InputBar";
import { useTheme } from "@/hooks/useTheme";
import { useChatStream } from "@/hooks/useChatStream";
import { useResumeWidth } from "@/hooks/useResumeWidth";
import { DEFAULT_RESUME_WIDTH } from "@/lib/resumeWidth";
import type { FoundEntry } from "@/types";

// Matches the lg breakpoint, where the resume sits beside the chat.
const RESUME_BESIDE_CHAT_QUERY = "(min-width: 1024px)";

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
  const { resumeWidth, setResumeWidth } = useResumeWidth();
  const [showResume, setShowResume] = useState(false);
  const [foundEntry, setFoundEntry] = useState<FoundEntry | null>(null);

  const openResume = () => {
    if (!window.matchMedia(RESUME_BESIDE_CHAT_QUERY).matches) return setShowResume(true);
    if (resumeWidth === 0) setResumeWidth(DEFAULT_RESUME_WIDTH);
  };

  const showInResume = (name: string) => {
    setFoundEntry({ name });
    openResume();
  };

  const changeResumeOpen = (open: boolean) => {
    setShowResume(open);
    if (!open) setFoundEntry(null);
  };

  return (
    <div className="h-dvh flex overflow-hidden">
      <ResumeSidebar
        foundEntry={foundEntry}
        width={resumeWidth}
        open={showResume}
        onOpenChange={changeResumeOpen}
      />
      <ResumeDivider width={resumeWidth} onWidthChange={setResumeWidth} />

      <div className="flex flex-col flex-1 min-w-0">
        <Header
          dark={dark}
          onToggleTheme={toggleTheme}
          hasMessages={messages.length > 0}
          streaming={streaming}
          onNewChat={newChat}
          resumeHidden={resumeWidth === 0}
          onOpenResume={openResume}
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
