import { readJson, writeJson } from "./storage";
import { INTERVIEW_LENGTHS, LIMITS, type InterviewLength } from "./types";

export type Theme = "light" | "dark";

export type Settings = {
  position: string;
  length: InterviewLength;
  theme: Theme;
};

// Spec: position defaults to «стажёр». Length default (5) is not in the spec — the shortest run is the
// gentlest first try for a nervous student; it can be changed in Settings.
export const DEFAULT_SETTINGS: Settings = { position: "стажёр", length: 5, theme: "light" };

function isSettings(value: unknown): value is Settings {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.position === "string" &&
    v.position.trim().length > 0 &&
    v.position.length <= LIMITS.positionChars &&
    (INTERVIEW_LENGTHS as readonly unknown[]).includes(v.length) &&
    (v.theme === "light" || v.theme === "dark")
  );
}

// Key "settings" is also read by the theme script in app/layout.tsx — keep the shape in sync.
export function loadSettings(): Settings {
  return readJson("settings", DEFAULT_SETTINGS, isSettings);
}

export function saveSettings(settings: Settings): boolean {
  return writeJson("settings", settings);
}
