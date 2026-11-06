import { History, MessageSquare, Settings } from "lucide-react";
import type { ReactNode } from "react";

export type Tab = "chat" | "history" | "settings";

const TABS: { id: Tab; label: string; Icon: typeof MessageSquare }[] = [
  { id: "chat", label: "Чат", Icon: MessageSquare },
  { id: "history", label: "История", Icon: History },
  { id: "settings", label: "Настройки", Icon: Settings },
];

type Props = {
  tab: Tab;
  onTabChange: (tab: Tab) => void;
  children: ReactNode;
};

// Left half: logo, navigation and the active section.
export function WorkPanel({ tab, onTabChange, children }: Props) {
  return (
    <section className="flex min-h-0 flex-1 flex-col bg-bg lg:h-full">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-4 py-3 lg:px-8 lg:py-4">
        <span className="text-2xl font-bold tracking-tight text-accent">Hirify</span>
        <nav aria-label="Разделы" className="flex gap-1 rounded-xl bg-surface p-1">
          {TABS.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  active ? "bg-card text-ink shadow-sm" : "text-muted hover:text-ink"
                }`}
              >
                <Icon aria-hidden className="hidden size-4 sm:block" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </section>
  );
}
