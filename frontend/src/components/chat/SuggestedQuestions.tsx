import { useRef } from "react";
import { StampText } from "@/components/StampText";
import {
  CapIcon,
  GlobeIcon,
  ReelIcon,
  BuildingIcon,
  WrenchIcon,
  BriefcaseIcon,
} from "@/components/icons";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/motion";
import { QuestionButton, type SuggestedQuestion } from "./QuestionButton";

export const SUGGESTED_QUESTIONS: SuggestedQuestion[] = [
  { Icon: CapIcon, label: "Thesis", text: "Tell me about his undergraduate thesis" },
  { Icon: GlobeIcon, label: "Internship", text: "What did he work on at Moonchild Productions?" },
  { Icon: ReelIcon, label: "Sinehan", text: "What is Sinehan and how does it work?" },
  { Icon: BuildingIcon, label: "Current role", text: "What is he building right now at CINTERLabs?" },
  { Icon: WrenchIcon, label: "Tech stack", text: "What is his full tech stack?" },
  { Icon: BriefcaseIcon, label: "Experience", text: "Walk me through his work experience" },
];

interface SuggestedQuestionsProps {
  onSelect: (question: string) => void;
}

export default function SuggestedQuestions({ onSelect }: SuggestedQuestionsProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from(".question-item", {
        y: 10,
        autoAlpha: 0,
        duration: 0.2,
        stagger: 0.04,
        ease: "power3.out",
      });
    },
    { scope: containerRef }
  );

  return (
    <div ref={containerRef} className="chat-column pb-10 pt-7 lg:pt-[clamp(1.75rem,7vh,4.5rem)]">
      <StampText as="h2" className="origin-left text-balance font-display text-headline text-ink">
        Ask me anything about his skills, experience, or projects.
      </StampText>
      <p className="mb-6 mt-3 text-sm text-ink-muted sm:mb-8 sm:mt-4 sm:text-base">
        Jerico's portfolio assistant
      </p>
      <ul className="grid gap-3.5 sm:grid-cols-2 sm:gap-4">
        {SUGGESTED_QUESTIONS.map((question) => (
          <li key={question.text} className="question-item">
            <QuestionButton question={question} onSelect={onSelect} showLabel className="h-full" />
          </li>
        ))}
      </ul>
    </div>
  );
}
