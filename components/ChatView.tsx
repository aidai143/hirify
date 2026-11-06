"use client";

import { ArrowUp, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { Settings } from "@/lib/settings";
import { LIMITS } from "@/lib/types";
import type { InterviewController } from "@/lib/useInterview";
import { ConfidenceSlider } from "./ConfidenceSlider";

type Props = {
  controller: InterviewController;
  settings: Settings;
};

const LENGTH_LABEL: Record<Settings["length"], string> = {
  5: "5 вопросов",
  8: "8 вопросов",
  12: "12 вопросов",
};

export function ChatView({ controller, settings }: Props) {
  const { interview } = controller;
  if (!interview) return <BeforeScreen controller={controller} settings={settings} />;
  if (interview.phase === "finished") return <FinishedPlaceholder controller={controller} />;
  return <Conversation controller={controller} />;
}

function BeforeScreen({ controller, settings }: { controller: InterviewController; settings: Settings }) {
  const [confidence, setConfidence] = useState(5);
  return (
    <div className="mx-auto flex max-w-md flex-col gap-8 px-4 py-10 lg:px-8 lg:py-16">
      <div>
        <h1 className="text-2xl font-bold text-ink lg:text-3xl">Как ты себя чувствуешь?</h1>
        <p className="mt-2 text-muted">Оцени, насколько уверенно ты идёшь на собеседование прямо сейчас.</p>
      </div>
      <ConfidenceSlider value={confidence} onChange={setConfidence} />
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => controller.start(confidence, settings)}
          disabled={controller.busy}
          className="min-h-12 rounded-xl bg-accent px-6 font-semibold text-accent-ink transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50"
        >
          Начать
        </button>
        <p className="text-sm text-muted">
          Позиция: {settings.position} · {LENGTH_LABEL[settings.length]}. Изменить можно в настройках.
        </p>
      </div>
    </div>
  );
}

function Conversation({ controller }: { controller: InterviewController }) {
  const { interview, streamingText, status, error, busy, canRetry, storageWarning } = controller;
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  const messages = interview?.messages ?? [];
  // A reply that is still streaming already counts as the current question.
  const hrTurns = messages.filter((m) => m.role === "hr").length + (streamingText ? 1 : 0);
  const total = interview?.plan.length ?? 0;
  const lastIsHr = messages[messages.length - 1]?.role === "hr";
  const canAnswer = !busy && lastIsHr && !interview?.endedEarly;

  // Keep the newest line in view while HR types.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length, streamingText, error]);

  function submit(e?: FormEvent) {
    e?.preventDefault();
    if (controller.send(draft)) setDraft("");
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-4 py-3 lg:px-8">
        <p className="text-sm text-muted" aria-live="polite">
          {hrTurns === 0 ? "Подключение…" : `Вопрос ${Math.min(hrTurns, total)} из ${total}`}
        </p>
        <button
          type="button"
          onClick={controller.end}
          disabled={busy}
          className="min-h-10 rounded-lg border border-line px-3 text-sm font-medium text-ink transition-colors duration-200 hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50"
        >
          Завершить интервью
        </button>
      </div>

      <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-6 lg:px-8" aria-live="polite">
        <ul className="flex flex-col gap-3">
          {messages.map((m, i) => (
            <Bubble key={i} role={m.role} text={m.text} />
          ))}
          {streamingText ? <Bubble role="hr" text={streamingText} /> : null}
        </ul>
        {status === "thinking" ? (
          <p className="mt-3 flex items-center gap-2 text-sm text-muted">
            <span aria-hidden className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="typing-dot block size-1.5 rounded-full bg-muted"
                  style={{ animationDelay: `${i * 0.2}s` }}
                />
              ))}
            </span>
            HR печатает…
          </p>
        ) : null}
        {error ? (
          <div role="alert" className="mt-4 rounded-xl border border-danger/40 px-4 py-3 text-sm text-danger">
            <p>{error}</p>
            {canRetry ? (
              <button
                type="button"
                onClick={controller.retry}
                className="mt-2 inline-flex min-h-10 items-center gap-2 rounded-lg px-1 font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
              >
                <RotateCcw aria-hidden className="size-4" />
                Повторить
              </button>
            ) : null}
          </div>
        ) : null}
        {storageWarning ? (
          <p className="mt-4 text-sm text-muted">
            Браузер не даёт сохранить интервью: после перезагрузки страницы оно пропадёт.
          </p>
        ) : null}
      </div>

      <form onSubmit={submit} className="shrink-0 border-t border-line p-3 lg:px-8 lg:py-4">
        <div className="flex items-end gap-2 rounded-2xl border border-line bg-card p-2 focus-within:border-accent">
          <label htmlFor="answer" className="sr-only">
            Ваш ответ
          </label>
          <textarea
            id="answer"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            maxLength={LIMITS.answerChars}
            rows={2}
            placeholder={canAnswer ? "Ваш ответ…" : "Дождитесь вопроса HR"}
            className="max-h-40 min-h-12 flex-1 resize-none bg-transparent px-2 py-1.5 text-ink outline-none placeholder:text-muted"
          />
          <button
            type="submit"
            disabled={!canAnswer || !draft.trim()}
            aria-label="Отправить ответ"
            className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-ink transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40"
          >
            <ArrowUp aria-hidden className="size-5" />
          </button>
        </div>
        <p className="mt-1.5 px-2 text-xs text-muted">Enter — отправить, Shift+Enter — новая строка</p>
      </form>
    </div>
  );
}

function Bubble({ role, text }: { role: "hr" | "user"; text: string }) {
  const isHr = role === "hr";
  return (
    <li className={`flex ${isHr ? "justify-start" : "justify-end"}`}>
      <p
        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 leading-relaxed ${
          isHr ? "rounded-bl-md bg-bubble-hr text-ink" : "rounded-br-md bg-accent text-accent-ink"
        }`}
      >
        <span className="sr-only">{isHr ? "HR: " : "Вы: "}</span>
        {text}
      </p>
    </li>
  );
}

// Step 4 replaces this with the review and the "after" rating.
function FinishedPlaceholder({ controller }: { controller: InterviewController }) {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-4 px-4 py-10 lg:px-8">
      <h2 className="text-xl font-bold text-ink">Интервью завершено</h2>
      <p className="text-muted">Разбор ответов появится здесь на шаге 4.</p>
      <button
        type="button"
        onClick={controller.reset}
        className="min-h-11 rounded-xl border border-line px-4 font-medium text-ink hover:bg-surface"
      >
        Новое интервью
      </button>
    </div>
  );
}
