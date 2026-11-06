import "server-only";
import { hasApiKey } from "./anthropic";

// Demo mode: scripted HR replies and a template review, no Claude calls, no spend.
// On when there is no API key, or forced with HIRIFY_DEMO=1 (e.g. to show the prototype without spending credits).
// The UI always labels demo mode, so this is never a silent substitute for the real model.
export function isDemoMode(): boolean {
  return process.env.HIRIFY_DEMO === "1" || !hasApiKey();
}
