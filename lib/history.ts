import { CHARACTER_IDS } from "./characters";
import { PERSONAS } from "./personas";
import { readJson, removeKey, writeJson } from "./storage";
import type { HistoryRecord } from "./types";

const KEY = "history";
// A saved interview with its chat is ~5–30 KB, so 50 stay well below the ~5 MB localStorage limit.
const MAX_RECORDS = 50;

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

function isMessage(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;
  const m = value as Record<string, unknown>;
  return (m.role === "hr" || m.role === "user") && typeof m.text === "string";
}

function isDetails(value: unknown): value is NonNullable<HistoryRecord["details"]> {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  const review = v.review as Record<string, unknown> | null | undefined;
  return (
    Array.isArray(v.plan) &&
    Array.isArray(v.messages) &&
    v.messages.every(isMessage) &&
    typeof review === "object" &&
    review !== null &&
    typeof review.summary === "string" &&
    Array.isArray(review.answers)
  );
}

// A record with broken details still shows in the list, just without the full chat.
function normalize(record: HistoryRecord): HistoryRecord {
  return record.details === undefined || isDetails(record.details) ? record : { ...record, details: undefined };
}

function isRecordList(value: unknown): value is HistoryRecord[] {
  return Array.isArray(value);
}

// Broken entries (manual edits, older versions) are skipped one by one instead of wiping the whole history.
export function loadHistory(): HistoryRecord[] {
  return readJson<unknown[]>(KEY, [], isRecordList).filter(isRecord).map(normalize);
}

// When the browser storage is full, the oldest records give way to the new one.
export function addToHistory(record: HistoryRecord): boolean {
  let records = [record, ...loadHistory()].slice(0, MAX_RECORDS);
  while (records.length > 0) {
    if (writeJson(KEY, records)) return true;
    if (records.length === 1) return false;
    records = records.slice(0, Math.ceil(records.length / 2));
  }
  return false;
}

export function clearHistory(): void {
  removeKey(KEY);
}
