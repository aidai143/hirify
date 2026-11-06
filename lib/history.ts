import { CHARACTER_IDS } from "./characters";
import { PERSONAS } from "./personas";
import { readJson, removeKey, writeJson } from "./storage";
import type { HistoryRecord } from "./types";

const KEY = "history";
// Plenty for an MVP and keeps localStorage far below its ~5 MB limit.
const MAX_RECORDS = 100;

function isRecord(value: unknown): value is HistoryRecord {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  const isScore = (n: unknown) => typeof n === "number" && n >= 1 && n <= 10;
  return (
    typeof v.id === "string" &&
    typeof v.date === "string" &&
    !Number.isNaN(Date.parse(v.date)) &&
    PERSONAS.some((p) => p.id === v.personaId) &&
    CHARACTER_IDS.includes(v.characterId as HistoryRecord["characterId"]) &&
    typeof v.position === "string" &&
    typeof v.planLength === "number" &&
    typeof v.answered === "number" &&
    typeof v.endedEarly === "boolean" &&
    isScore(v.confidenceBefore) &&
    isScore(v.confidenceAfter) &&
    typeof v.summary === "string"
  );
}

function isRecordList(value: unknown): value is HistoryRecord[] {
  return Array.isArray(value);
}

// Broken entries (manual edits, older versions) are skipped one by one instead of wiping the whole history.
export function loadHistory(): HistoryRecord[] {
  return readJson<unknown[]>(KEY, [], isRecordList).filter(isRecord);
}

export function addToHistory(record: HistoryRecord): boolean {
  return writeJson(KEY, [record, ...loadHistory()].slice(0, MAX_RECORDS));
}

export function clearHistory(): void {
  removeKey(KEY);
}
