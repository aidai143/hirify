import { connection } from "next/server";
import { Suspense } from "react";
import { ClientApp } from "@/components/ClientApp";
import { isDemoMode } from "@/lib/server/mode";

export default function Home() {
  return (
    <Suspense fallback={<main className="h-dvh bg-bg" />}>
      <App />
    </Suspense>
  );
}

// Reads the mode per request, not at build time: adding a key to .env.local switches demo off.
async function App() {
  await connection();
  return <ClientApp demo={isDemoMode()} />;
}
