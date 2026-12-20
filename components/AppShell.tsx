"use client";

import { useState } from "react";
import { clearHistory, loadHistory } from "@/lib/history";
import { getPersona } from "@/lib/personas";
import { loadSettings, saveSettings, type Settings } from "@/lib/settings";
import { useInterview } from "@/lib/useInterview";
import { ChatView } from "./ChatView";
import { HistoryView } from "./HistoryView";
import { PersonaPanel } from "./PersonaPanel";
import { SettingsView } from "./SettingsView";
import { WorkPanel, type Tab } from "./WorkPanel";

type Props = { demo: boolean; email: string; onSignOut: () => void };

// Desktop: strict 50/50, work panel left, interviewer right.
// Narrow screens: interviewer collapses into a strip above the chat.
export function AppShell({ demo, email, onSignOut }: Props) {
  const [tab, setTab] = useState<Tab>("chat");
  const [settings, setSettings] = useState(loadSettings);
  const [history, setHistory] = useState(loadHistory);
  const controller = useInterview();
  const persona = getPersona(controller.interview?.personaId ?? controller.draft.personaId);

  function updateSettings(next: Settings) {
    setSettings(next);
    saveSettings(next);
    // Same attribute the pre-paint script in app/layout.tsx sets.
    if (next.theme === "dark") document.documentElement.dataset.theme = "dark";
    else delete document.documentElement.dataset.theme;
  }

  function handleClearHistory() {
    clearHistory();
    setHistory(loadHistory());
  }

  function handleSaved() {
    setHistory(loadHistory());
    setTab("history");
  }

  return (
    <main className="flex h-dvh flex-col lg:grid lg:grid-cols-2">
      <div className="order-1 lg:order-2 lg:h-dvh">
        <PersonaPanel persona={persona} status={controller.status} />
      </div>
      <div className="order-2 flex min-h-0 flex-1 flex-col lg:order-1 lg:h-dvh">
        <WorkPanel tab={tab} onTabChange={setTab} demo={demo} email={email} onSignOut={onSignOut}>
          {tab === "chat" ? (
            <ChatView controller={controller} settings={settings} demo={demo} onSaved={handleSaved} />
          ) : tab === "history" ? (
            <HistoryView records={history} onStart={() => setTab("chat")} />
          ) : (
            <SettingsView
              settings={settings}
              onChange={updateSettings}
              historyCount={history.length}
              onClearHistory={handleClearHistory}
              interviewActive={Boolean(controller.interview)}
            />
          )}
        </WorkPanel>
      </div>
    </main>
  );
}
