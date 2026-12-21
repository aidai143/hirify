"use client";

import { useRef, useState } from "react";
import type { HrStatus } from "@/components/PersonaPanel";
import { toAnswerPairs } from "./answer-pairs";
import { CHARACTER_IDS } from "./characters";
import { addToHistory } from "./history";
import { buildPlan } from "./interview-plan";
import { authHeaders } from "./supabase/client";
import { saveSession } from "./supabase/metrics";
import { PERSONAS, type Persona } from "./personas";
import type { Settings } from "./settings";
import { readJson, removeKey, writeJson } from "./storage";
import {
  LIMITS,
  type ActiveInterview,
  type CharacterId,
  type HistoryRecord,
  type InterviewStreamEvent,
  type Review,
} from "./types";

const ACTIVE_KEY = "active";

export type Draft = { personaId: Persona["id"]; characterId: CharacterId };
export type ReviewState = { status: "idle" | "loading" } | { status: "error"; message: string };

// Face and character are drawn independently, so the portrait never gives away the HR style.
function drawDraft(): Draft {
  const pick = <T,>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)];
  return { personaId: pick(PERSONAS).id, characterId: pick(CHARACTER_IDS) };
}

function isActiveInterview(value: unknown): value is ActiveInterview {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    PERSONAS.some((p) => p.id === v.personaId) &&
    CHARACTER_IDS.includes(v.characterId as CharacterId) &&
    typeof v.position === "string" &&
    Array.isArray(v.plan) &&
    Array.isArray(v.messages) &&
    typeof v.confidenceBefore === "number" &&
    (v.phase === "interview" || v.phase === "finished")
  );
}

function isReview(value: unknown): value is Review {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.summary === "string" && Array.isArray(v.answers) && typeof v.demo === "boolean";
}

function awaitingHr(interview: ActiveInterview): boolean {
  const last = interview.messages[interview.messages.length - 1];
  return interview.phase === "interview" && (!last || last.role === "user" || interview.endedEarly);
}

function needsReview(interview: ActiveInterview | null): boolean {
  return Boolean(interview && interview.phase === "finished" && !interview.review);
}

const LOST_REPLY = "Ответ HR не дошёл. Нажмите «Повторить».";
const LOST_REVIEW = "Разбор не загрузился. Нажмите «Повторить».";

export function useInterview() {
  // Restored once on first render (the app renders only in the browser, see ClientApp).
  const [restored] = useState(() => readJson<ActiveInterview | null>(ACTIVE_KEY, null, isActiveInterview));
  const [interview, setInterview] = useState<ActiveInterview | null>(restored);
  const [draft, setDraft] = useState<Draft>(() => restored ?? drawDraft());
  const [status, setStatus] = useState<HrStatus>("listening");
  const [streamingText, setStreamingText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(() => (restored && awaitingHr(restored) ? LOST_REPLY : null));
  const [reviewState, setReviewState] = useState<ReviewState>(() =>
    needsReview(restored) ? { status: "error", message: LOST_REVIEW } : { status: "idle" },
  );
  const [storageWarning, setStorageWarning] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const busy = status !== "listening";

  function persist(next: ActiveInterview) {
    setInterview(next);
    setStorageWarning(!writeJson(ACTIVE_KEY, next));
  }

  async function requestReview(current: ActiveInterview) {
    setReviewState({ status: "loading" });
    try {
      const response = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify({
          characterId: current.characterId,
          position: current.position,
          planLength: current.plan.length,
          endedEarly: current.endedEarly,
          pairs: toAnswerPairs(current),
        }),
      });
      const data: unknown = await response.json().catch(() => null);
      const review = (data as { review?: unknown } | null)?.review;
      if (!response.ok || !isReview(review)) {
        const message = (data as { error?: unknown } | null)?.error;
        setReviewState({
          status: "error",
          message: typeof message === "string" ? message : `Разбор не получился (ошибка ${response.status}). Нажмите «Повторить».`,
        });
        return;
      }
      persist({ ...current, review });
      setReviewState({ status: "idle" });
    } catch (err) {
      console.error("[review] request failed", err);
      setReviewState({ status: "error", message: "Нет связи с сервером. Нажмите «Повторить»." });
    }
  }

  async function requestTurn(current: ActiveInterview, mode: "next" | "farewell") {
    const controller = new AbortController();
    abortRef.current = controller;
    setError(null);
    setStatus("thinking");
    setStreamingText("");

    let text = "";
    let done: { final: boolean } | null = null;
    let streamError: string | null = null;

    try {
      const response = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify({
          personaId: current.personaId,
          characterId: current.characterId,
          position: current.position,
          plan: current.plan,
          messages: current.messages,
          mode,
        }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        const data: unknown = await response.json().catch(() => null);
        const message = (data as { error?: unknown } | null)?.error;
        streamError = typeof message === "string" ? message : `Ошибка сервера (${response.status}).`;
      } else {
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = "";
        while (true) {
          const { value, done: finished } = await reader.read();
          if (finished) break;
          buffer += value;
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.trim()) continue;
            const event = JSON.parse(line) as InterviewStreamEvent;
            if (event.t === "delta") {
              text += event.text;
              setStreamingText(text);
              setStatus("typing");
            } else if (event.t === "done") {
              done = { final: event.final };
            } else {
              streamError = event.message;
            }
          }
        }
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      console.error("[interview] request failed", err);
      streamError = "Нет связи с сервером. Проверьте, что запущен npm run dev, и нажмите «Повторить».";
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setStatus("listening");
      setStreamingText(null);
    }

    const reply = text.trim();
    if (streamError) {
      setError(streamError);
    } else if (!done) {
      setError("Связь прервалась на середине ответа. Нажмите «Повторить».");
    } else if (!reply) {
      setError("HR ответил пустым сообщением. Нажмите «Повторить».");
    } else {
      const next: ActiveInterview = {
        ...current,
        messages: [...current.messages, { role: "hr", text: reply }],
        phase: done.final ? "finished" : "interview",
      };
      persist(next);
      if (done.final) void requestReview(next);
    }
  }

  function start(confidenceBefore: number, settings: Settings) {
    if (busy) return;
    const next: ActiveInterview = {
      id: crypto.randomUUID(),
      startedAt: new Date().toISOString(),
      personaId: draft.personaId,
      characterId: draft.characterId,
      position: settings.position.trim().slice(0, LIMITS.positionChars),
      plan: buildPlan(settings.length),
      messages: [],
      confidenceBefore,
      phase: "interview",
      endedEarly: false,
    };
    persist(next);
    void requestTurn(next, "next");
  }

  function send(rawText: string): boolean {
    const text = rawText.trim();
    if (!interview || busy || !text || text.length > LIMITS.answerChars) return false;
    if (interview.phase !== "interview" || interview.endedEarly) return false;
    const last = interview.messages[interview.messages.length - 1];
    if (!last || last.role !== "hr") return false;
    const next: ActiveInterview = { ...interview, messages: [...interview.messages, { role: "user", text }] };
    persist(next);
    void requestTurn(next, "next");
    return true;
  }

  function end() {
    if (!interview || busy || interview.phase !== "interview") return;
    const next = { ...interview, endedEarly: true };
    persist(next);
    void requestTurn(next, "farewell");
  }

  function retry() {
    if (!interview || busy || !awaitingHr(interview)) return;
    void requestTurn(interview, interview.endedEarly ? "farewell" : "next");
  }

  function retryReview() {
    if (!interview || !needsReview(interview) || reviewState.status === "loading") return;
    void requestReview(interview);
  }

  // Drops the current interview and draws a new HR for the next one.
  function reset() {
    abortRef.current?.abort();
    removeKey(ACTIVE_KEY);
    setInterview(null);
    setError(null);
    setReviewState({ status: "idle" });
    setStatus("listening");
    setStreamingText(null);
    setDraft(drawDraft());
  }

  // Saves the finished interview with the "after" rating into History, then clears it.
  function finish(confidenceAfter: number, feedback: { rating: number; improvement: string }): boolean {
    if (!interview || !interview.review) return false;
    const record: HistoryRecord = {
      id: interview.id,
      date: new Date().toISOString(),
      personaId: interview.personaId,
      characterId: interview.characterId,
      position: interview.position,
      planLength: interview.plan.length,
      answered: toAnswerPairs(interview).length,
      endedEarly: interview.endedEarly,
      confidenceBefore: interview.confidenceBefore,
      confidenceAfter,
      summary: interview.review.summary,
      details: { plan: interview.plan, messages: interview.messages, review: interview.review },
    };
    if (!addToHistory(record)) return false;
    void saveSession({
      client_id: interview.id,
      position: interview.position,
      persona_id: interview.personaId,
      character_id: interview.characterId,
      plan_length: record.planLength,
      answered: record.answered,
      ended_early: interview.endedEarly,
      demo: interview.review.demo,
      confidence_before: interview.confidenceBefore,
      confidence_after: confidenceAfter,
      feedback_rating: feedback.rating,
      improvement: feedback.improvement.trim().slice(0, 300) || null,
    });
    reset();
    return true;
  }

  return {
    interview,
    draft,
    status,
    streamingText,
    error,
    reviewState,
    storageWarning,
    busy,
    canRetry: Boolean(interview && error && awaitingHr(interview)),
    start,
    send,
    end,
    retry,
    retryReview,
    reset,
    finish,
  };
}

export type InterviewController = ReturnType<typeof useInterview>;
