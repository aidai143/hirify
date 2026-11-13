import type { Persona } from "./personas";

export type CharacterId = "friendly" | "strict" | "hurried";

export type InterviewLength = 5 | 8 | 12;
export const INTERVIEW_LENGTHS: readonly InterviewLength[] = [5, 8, 12];

// One HR question turn: a question from the bank or a follow-up on the previous answer.
export type PlanStep = { kind: "main"; question: number } | { kind: "followup" };

export type ChatRole = "hr" | "user";
export type ChatMessage = { role: ChatRole; text: string };

export type ActiveInterview = {
  id: string;
  startedAt: string;
  personaId: Persona["id"];
  characterId: CharacterId;
  position: string;
  plan: PlanStep[];
  messages: ChatMessage[];
  confidenceBefore: number;
  phase: "interview" | "finished";
  endedEarly: boolean;
  review?: Review;
};

// One answered question: what HR asked (plan step + the exact wording) and what the candidate said.
export type AnswerPair = { step: PlanStep; question: string; answer: string };

export type ReviewAnswer = { good: string; weak: string; better: string; example: string };

export type Review = {
  summary: string;
  answers: ReviewAnswer[];
  // true when the review was built from templates (demo mode), not by the model.
  demo: boolean;
};

export type HistoryRecord = {
  id: string;
  date: string;
  personaId: Persona["id"];
  characterId: CharacterId;
  position: string;
  planLength: number;
  answered: number;
  endedEarly: boolean;
  confidenceBefore: number;
  confidenceAfter: number;
  summary: string;
  // Added 2026-11-13; records saved before that have only the summary.
  details?: { plan: PlanStep[]; messages: ChatMessage[]; review: Review };
};

// Limits shared by the client (input hints) and the server (validation).
export const LIMITS = {
  answerChars: 2000,
  // HR replies are 1–3 sentences; the farewell may answer the candidate's questions. 1024 tokens fit well under this.
  hrChars: 6000,
  positionChars: 60,
} as const;

// Stream protocol between /api/interview and the browser: one JSON object per line.
export type InterviewStreamEvent =
  | { t: "delta"; text: string }
  | { t: "done"; final: boolean }
  | { t: "error"; message: string };
