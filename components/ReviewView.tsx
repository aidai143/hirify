"use client";

import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { toAnswerPairs } from "@/lib/answer-pairs";
import { CHARACTERS } from "@/lib/characters";
import { getPersona } from "@/lib/personas";
import type { InterviewController } from "@/lib/useInterview";
import { ConfidenceSlider } from "./ConfidenceSlider";
import { ReviewAnswers, ReviewSummary } from "./ReviewCards";
import { button, card, sectionTitle } from "./ui";

type Props = {
  controller: InterviewController;
  onSaved: () => void;
};

export function ReviewView({ controller, onSaved }: Props) {
  const { interview } = controller;
  if (!interview) return null;

  const persona = getPersona(interview.personaId);
  const character = CHARACTERS[interview.characterId];
  const review = interview.review;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-8 lg:px-8 lg:py-10">
      <h1 className={sectionTitle}>Разбор интервью</h1>

      <section aria-label="Тип HR" className={`reveal ${card} flex items-center gap-4 p-5`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- local SVG */}
        <img
          src={persona.image}
          alt=""
          className="size-16 shrink-0 rounded-full object-cover object-top"
          style={{ backgroundColor: persona.backdrop }}
        />
        <div className="min-w-0">
          <p className="text-sm text-muted">Характер вашего HR, {persona.name}</p>
          <p className="text-2xl font-bold text-accent">{character.label}</p>
          <p className="mt-1 text-sm text-ink">{character.description}</p>
        </div>
      </section>

      {!review ? (
        <ReviewPending controller={controller} />
      ) : (
        <>
          <ReviewSummary review={review} />
          <ReviewAnswers pairs={toAnswerPairs(interview)} review={review} />

          <AfterRating controller={controller} onSaved={onSaved} />
        </>
      )}
    </div>
  );
}

function ReviewPending({ controller }: { controller: InterviewController }) {
  const { reviewState } = controller;
  if (reviewState.status === "error") {
    return (
      <div role="alert" className="rounded-xl border border-danger/40 px-4 py-3 text-sm text-danger">
        <p>{reviewState.message}</p>
        <button type="button" onClick={controller.retryReview} className={`${button.quiet} mt-2 text-danger`}>
          <RotateCcw aria-hidden className="size-4" />
          Повторить
        </button>
      </div>
    );
  }
  return (
    <div aria-live="polite" className="flex flex-col gap-3">
      <p className="text-muted">Готовим разбор ваших ответов…</p>
      {[0, 1, 2].map((i) => (
        <div key={i} className={`${card} h-32 animate-pulse bg-surface`} />
      ))}
    </div>
  );
}

function AfterRating({ controller, onSaved }: Props) {
  const before = controller.interview?.confidenceBefore ?? 5;
  const [after, setAfter] = useState(before);
  const [saveError, setSaveError] = useState(false);
  const [rating, setRating] = useState(0);
  const [improvement, setImprovement] = useState("");
  const delta = after - before;

  function save() {
    if (rating === 0) return;
    if (controller.finish(after, { rating, improvement })) onSaved();
    else setSaveError(true);
  }

  return (
    <section aria-label="Оценка после интервью" className={`${card} flex flex-col gap-6 p-5 lg:p-6`}>
      <div>
        <h2 className="text-xl font-bold text-ink">Как ты себя чувствуешь теперь?</h2>
        <p className="mt-1 text-sm text-muted">
          До интервью: {before} из 10.{" "}
          {delta === 0 ? "Пока без изменений." : delta > 0 ? `Сейчас на ${delta} выше.` : `Сейчас на ${-delta} ниже.`}
        </p>
      </div>
      <ConfidenceSlider value={after} onChange={setAfter} />

      <div>
        <h3 className="text-base font-bold text-ink">Насколько полезен этот разбор?</h3>
        <div role="radiogroup" aria-label="Оценка разбора от 1 до 5" className="mt-3 flex gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              onClick={() => setRating(n)}
              className={`${button.secondary} flex-1 ${rating === n ? "border-accent bg-accent text-accent-ink hover:bg-accent" : ""}`}
            >
              {n}
            </button>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs text-muted">
          <span>1 — бесполезен</span>
          <span>5 — очень полезен</span>
        </div>
      </div>

      <div>
        <label htmlFor="improvement" className="text-base font-bold text-ink">
          Что конкретно вы улучшите в своих ответах?
        </label>
        <p className="mt-1 text-sm text-muted">Необязательно, но поможет нам сделать разбор лучше.</p>
        <textarea
          id="improvement"
          rows={3}
          maxLength={300}
          value={improvement}
          onChange={(e) => setImprovement(e.target.value)}
          placeholder="Например: буду приводить конкретные цифры и результаты"
          className="mt-2 w-full rounded-xl border border-line bg-bg px-4 py-3 text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        />
      </div>

      <button type="button" onClick={save} disabled={rating === 0} className={button.primary}>
        {rating === 0 ? "Поставьте оценку разбору" : "Сохранить в историю"}
      </button>
      {saveError ? (
        <p role="alert" className="text-sm text-danger">
          Браузер не дал сохранить историю. Проверьте, не включён ли приватный режим.
        </p>
      ) : null}
    </section>
  );
}
