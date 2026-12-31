import { useLayoutEffect, useRef, useState } from "react";
import type { Message } from "@/types";
import { prefersReducedMotion } from "@/lib/motion";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import MessageBubble from "./MessageBubble";
import { QuestionButton } from "./QuestionButton";
import SuggestedQuestions, { SUGGESTED_QUESTIONS } from "./SuggestedQuestions";

const FOLLOW_UP_COUNT = 3;
const BOTTOM_TOLERANCE_PX = 24;

interface ChatWindowProps {
  messages: Message[];
  streaming: boolean;
  onSuggestedQuestion: (question: string) => void;
  onRetry: () => void;
  onShowFull: () => void;
  onShowInResume: (entryName: string) => void;
}

export default function ChatWindow({
  messages,
  streaming,
  onSuggestedQuestion,
  onRetry,
  onShowFull,
  onShowInResume,
}: ChatWindowProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const previousScrollTop = useRef(0);
  const [following, setFollowing] = useState(true);

  useLayoutEffect(() => setFollowing(true), [messages.length]);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !following || messages.length === 0) return;

    // The scroll event can arrive after this render, so check for a manual
    // scroll here too or it would be undone.
    const { scrollTop, scrollHeight, clientHeight } = viewport;
    const scrolledUp = scrollTop < previousScrollTop.current - 1;
    if (scrolledUp && scrollHeight - clientHeight - scrollTop > 1) {
      previousScrollTop.current = scrollTop;
      setFollowing(false);
      return;
    }
    viewport.scrollTo({
      top: scrollHeight,
      behavior: prefersReducedMotion() ? "instant" : "smooth",
    });
    previousScrollTop.current = viewport.scrollTop;
  }, [messages, following]);

  const handleScroll = () => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const { scrollTop, scrollHeight, clientHeight } = viewport;
    const distanceFromBottom = scrollHeight - clientHeight - scrollTop;
    const scrolledUp = scrollTop < previousScrollTop.current;

    if (scrolledUp && distanceFromBottom > 1) setFollowing(false);
    if (!scrolledUp && distanceFromBottom <= BOTTOM_TOLERANCE_PX) setFollowing(true);
    previousScrollTop.current = scrollTop;
  };

  const asked = new Set(messages.map(({ content }) => content));
  const followUps = SUGGESTED_QUESTIONS.filter(({ text }) => !asked.has(text)).slice(
    0,
    FOLLOW_UP_COUNT
  );
  const lastIndex = messages.length - 1;
  const showFollowUps = messages.length > 0 && !streaming && !messages[lastIndex].failure;

  return (
    <div className="relative flex-1 min-h-0">
      <ScrollArea
        className="h-full bg-paper"
        viewportRef={viewportRef}
        onScrollCapture={handleScroll}
      >
        {messages.length === 0 ? (
          <SuggestedQuestions onSelect={onSuggestedQuestion} />
        ) : (
          <div className="chat-column pb-14 pt-7 sm:pt-10">
            <div role="log" aria-busy={streaming}>
              {messages.map((message, index) => (
                <MessageBubble
                  key={index}
                  message={message}
                  onRetry={index === lastIndex ? onRetry : undefined}
                  onShowFull={onShowFull}
                  onShowInResume={onShowInResume}
                />
              ))}
            </div>

            {showFollowUps && followUps.length > 0 && (
              <nav
                aria-label="Suggested questions"
                className="fade-in question-grid mt-5 border-t-3 border-ink pt-6"
              >
                {followUps.map((question) => (
                  <QuestionButton
                    key={question.text}
                    question={question}
                    onSelect={onSuggestedQuestion}
                  />
                ))}
              </nav>
            )}
          </div>
        )}
      </ScrollArea>

      {!following && messages.length > 0 && (
        <Button
          variant="outline"
          onClick={() => setFollowing(true)}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 active:-translate-x-1/2"
        >
          Jump to latest
        </Button>
      )}
    </div>
  );
}
