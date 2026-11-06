"use client";

import { useState } from "react";
import { getPersona } from "@/lib/personas";
import { loadSettings } from "@/lib/settings";
import { useInterview } from "@/lib/useInterview";
import { ChatView } from "./ChatView";
import { PersonaPanel } from "./PersonaPanel";
import { WorkPanel, type Tab } from "./WorkPanel";

// Desktop: strict 50/50, work panel left, interviewer right.
// Narrow screens: interviewer collapses into a strip above the chat.
export function AppShell() {
  const [tab, setTab] = useState<Tab>("chat");
  const [settings] = useState(loadSettings);
  const controller = useInterview();
  const persona = getPersona(controller.interview?.personaId ?? controller.draft.personaId);

  return (
    <main className="flex h-dvh flex-col lg:grid lg:grid-cols-2">
      <div className="order-1 lg:order-2 lg:h-dvh">
        <PersonaPanel persona={persona} status={controller.status} />
      </div>
      <div className="order-2 flex min-h-0 flex-1 flex-col lg:order-1 lg:h-dvh">
        <WorkPanel tab={tab} onTabChange={setTab}>
          {tab === "chat" ? (
            <ChatView controller={controller} settings={settings} />
          ) : (
            <p className="p-8 text-muted">Раздел появится на шаге 5.</p>
          )}
        </WorkPanel>
      </div>
    </main>
  );
}
