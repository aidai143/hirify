import { FIRST_QUESTION, LAST_QUESTION, QUESTION_BANK } from "./questions";
import type { InterviewLength, PlanStep } from "./types";

// Agreed 2026-11-06: length = number of HR question turns.
// 5  → first + 3 random from the middle (bank order kept) + last.
// 8  → the whole bank.
// 12 → the whole bank + 4 follow-ups, so the bank never has to be padded with invented questions.
const FOLLOWUP_AFTER = new Set([0, 2, 4, 6]);

export function buildPlan(length: InterviewLength, random: () => number = Math.random): PlanStep[] {
  const all = QUESTION_BANK.map((_, i) => i);
  const middle = all.filter((i) => i !== FIRST_QUESTION && i !== LAST_QUESTION);

  if (length === 5) {
    const picked = shuffle(middle, random).slice(0, 3).sort((a, b) => a - b);
    return [FIRST_QUESTION, ...picked, LAST_QUESTION].map((question) => ({ kind: "main", question }));
  }

  const steps: PlanStep[] = [];
  for (const question of all) {
    steps.push({ kind: "main", question });
    if (length === 12 && FOLLOWUP_AFTER.has(question)) steps.push({ kind: "followup" });
  }
  return steps;
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
