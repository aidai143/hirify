import { History, LogOut, MessageSquare, Settings } from "lucide-react";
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
  demo: boolean;
  email: string;
  onSignOut: () => void;
  children: ReactNode;
};

// Left half: logo, navigation and the active section.
export function WorkPanel({ tab, onTabChange, demo, email, onSignOut, children }: Props) {
  return (
    <section className="flex min-h-0 flex-1 flex-col bg-bg lg:h-full">
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-4 py-3 lg:px-8 lg:py-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl font-bold tracking-tight text-accent">Hirify</span>
          {demo ? (
            <span
              title="ИИ не подключён: ответы HR и разбор заготовлены заранее"
              className="rounded-full border border-line px-2 py-0.5 text-xs font-medium text-muted"
            >
              Демо
            </span>
          ) : null}
        </div>
        <nav aria-label="Разделы" className="flex gap-1 rounded-xl bg-surface p-1">
          {TABS.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-10 items-center gap-2 rounded-lg px-2.5 text-sm sm:px-3 font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  active ? "bg-card text-ink shadow-sm" : "text-muted hover:text-ink"
                }`}
              >
                <Icon aria-hidden className="hidden size-4 sm:block" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
        {email ? <span className="hidden max-w-44 truncate text-xs text-muted xl:block">{email}</span> : null}
        <button
          type="button"
          onClick={onSignOut}
          title={email ? `Выйти (${email})` : "Выйти"}
          aria-label="Выйти из аккаунта"
          className="flex size-10 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <LogOut aria-hidden className="size-4" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </section>
  );
}
