"use client";

import { useRef, useState } from "react";
import type { HrStatus } from "@/components/PersonaPanel";
import { buildPlan } from "./interview-plan";
import { PERSONAS, type Persona } from "./personas";
import type { Settings } from "./settings";
import { readJson, removeKey, writeJson } from "./storage";
import { LIMITS, type ActiveInterview, type CharacterId, type InterviewStreamEvent } from "./types";

const CHARACTERS: readonly CharacterId[] = ["friendly", "strict", "hurried"];
const ACTIVE_KEY = "active";

export type Draft = { personaId: Persona["id"]; characterId: CharacterId };

// Face and character are drawn independently, so the portrait never gives away the HR style.
function drawDraft(): Draft {
  const pick = <T,>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)];
  return { personaId: pick(PERSONAS).id, characterId: pick(CHARACTERS) };
}

function isActiveInterview(value: unknown): value is ActiveInterview {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    PERSONAS.some((p) => p.id === v.personaId) &&
    CHARACTERS.includes(v.characterId as CharacterId) &&
    typeof v.position === "string" &&
    Array.isArray(v.plan) &&
    Array.isArray(v.messages) &&
    typeof v.confidenceBefore === "number" &&
    (v.phase === "interview" || v.phase === "finished")
  );
}

function awaitingHr(interview: ActiveInterview): boolean {
  const last = interview.messages[interview.messages.length - 1];
  return interview.phase === "interview" && (!last || last.role === "user" || interview.endedEarly);
}

const LOST_REPLY = "Ответ HR не дошёл. Нажмите «Повторить».";

export function useInterview() {
  // Restored once on first render (the app renders only in the browser, see ClientApp).
  const [restored] = useState(() => readJson<ActiveInterview | null>(ACTIVE_KEY, null, isActiveInterview));
  const [interview, setInterview] = useState<ActiveInterview | null>(restored);
  const [draft, setDraft] = useState<Draft>(() => restored ?? drawDraft());
  const [status, setStatus] = useState<HrStatus>("listening");
  const [streamingText, setStreamingText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(() => (restored && awaitingHr(restored) ? LOST_REPLY : null));
  const [storageWarning, setStorageWarning] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const busy = status !== "listening";

  function persist(next: ActiveInterview) {
    setInterview(next);
    setStorageWarning(!writeJson(ACTIVE_KEY, next));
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
        headers: { "Content-Type": "application/json" },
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
      persist({
        ...current,
        messages: [...current.messages, { role: "hr", text: reply }],
        phase: done.final ? "finished" : "interview",
      });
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

  // Drops the current interview and draws a new HR for the next one.
  function reset() {
    abortRef.current?.abort();
    removeKey(ACTIVE_KEY);
    setInterview(null);
    setError(null);
    setStatus("listening");
    setStreamingText(null);
    setDraft(drawDraft());
  }

  return {
    interview,
    draft,
    status,
    streamingText,
    error,
    storageWarning,
    busy,
    canRetry: Boolean(interview && error && awaitingHr(interview)),
    start,
    send,
    end,
    retry,
    reset,
  };
}

export type InterviewController = ReturnType<typeof useInterview>;
