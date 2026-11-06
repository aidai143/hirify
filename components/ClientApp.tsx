"use client";

import dynamic from "next/dynamic";

// The whole app state lives in localStorage, which exists only in the browser.
// Rendering only on the client avoids a server/browser mismatch on first paint.
export const ClientApp = dynamic(() => import("./AppShell").then((m) => m.AppShell), {
  ssr: false,
  loading: () => <main className="h-dvh bg-bg" />,
});
