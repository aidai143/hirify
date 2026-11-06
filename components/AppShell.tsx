"use client";

import { useState } from "react";
import { PERSONAS } from "@/lib/personas";
import { PersonaPanel } from "./PersonaPanel";
import { WorkPanel, type Tab } from "./WorkPanel";

// Desktop: strict 50/50, work panel left, interviewer right.
// Narrow screens: interviewer collapses into a strip above the chat.
export function AppShell() {
  const [tab, setTab] = useState<Tab>("chat");
  const persona = PERSONAS[0];

  return (
    <main className="flex h-dvh flex-col lg:grid lg:grid-cols-2">
      <div className="order-1 lg:order-2 lg:h-dvh">
        <PersonaPanel persona={persona} status="listening" />
      </div>
      <div className="order-2 flex min-h-0 flex-1 flex-col lg:order-1 lg:h-dvh">
        <WorkPanel tab={tab} onTabChange={setTab}>
          <div className="p-8 text-muted">Раздел «{tab}» — каркас шага 1.</div>
        </WorkPanel>
      </div>
    </main>
  );
}
