import { Button } from "@/components/ui/button";
import { PlusIcon, SunIcon, MoonIcon } from "@/components/icons";

interface HeaderProps {
  dark: boolean;
  onToggleTheme: () => void;
  hasMessages: boolean;
  streaming: boolean;
  onNewChat: () => void;
  resumeHidden: boolean;
  onOpenResume: () => void;
}

export function Header({
  dark,
  onToggleTheme,
  hasMessages,
  streaming,
  onNewChat,
  resumeHidden,
  onOpenResume,
}: HeaderProps) {
  return (
    <header className="flex shrink-0 items-center gap-3 border-b-3 border-ink bg-paper px-4 py-3 sm:px-6">
      <Button variant="flat" onClick={onOpenResume} className={resumeHidden ? undefined : "lg:hidden"}>
        Resume
      </Button>

      <h1 className="mr-auto font-display text-xl leading-none">PROXY</h1>

      {hasMessages && (
        <Button variant="flat" onClick={onNewChat} disabled={streaming} aria-label="New chat">
          <PlusIcon className="h-5 w-5" aria-hidden />
          <span className="hidden sm:inline">New chat</span>
        </Button>
      )}

      <Button
        variant="flat"
        size="icon"
        onClick={onToggleTheme}
        aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      >
        {dark ? (
          <SunIcon className="h-5 w-5" aria-hidden />
        ) : (
          <MoonIcon className="h-5 w-5" aria-hidden />
        )}
      </Button>
    </header>
  );
}
