"use client";

import { CircleCheck, CircleAlert, Lightbulb, RotateCcw } from "lucide-react";
import { useState } from "react";
import { toAnswerPairs } from "@/lib/answer-pairs";
import { CHARACTERS } from "@/lib/characters";
import { getPersona } from "@/lib/personas";
import { QUESTION_BANK } from "@/lib/questions";
import type { InterviewController } from "@/lib/useInterview";
import { ConfidenceSlider } from "./ConfidenceSlider";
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
          <section aria-label="Общий вывод" className="appear rounded-2xl bg-accent-soft p-5">
            <h2 className="font-semibold text-ink">Общий вывод</h2>
            <p className="mt-2 leading-relaxed text-ink">{review.summary}</p>
            {review.demo ? (
              <p className="mt-3 text-xs text-muted">Демо-разбор: собран по шаблону, без ИИ.</p>
            ) : null}
          </section>

          <ol className="flex flex-col gap-4">
            {toAnswerPairs(interview).map((pair, i) => {
              const item = review.answers[i];
              if (!item) return null;
              return (
                <li key={i} className={`appear ${card} p-5`} style={{ animationDelay: `${Math.min(i, 6) * 80}ms` }}>
                  <p className="text-sm text-muted">Вопрос {i + 1}</p>
                  {/* HR's line also holds greetings and reactions, so the card shows the clean bank question. */}
                  <h3 className="mt-1 font-semibold text-ink">
                    {pair.step.kind === "main" ? QUESTION_BANK[pair.step.question] : `Уточняющий вопрос: ${pair.question}`}
                  </h3>
                  <blockquote className="mt-3 border-l-2 border-line pl-3 text-sm text-muted">
                    <span className="sr-only">Ваш ответ: </span>
                    {pair.answer}
                  </blockquote>
                  <dl className="mt-4 flex flex-col gap-3">
                    <Point Icon={CircleCheck} tone="text-good" title="Что было хорошо" text={item.good} />
                    <Point Icon={CircleAlert} tone="text-warn" title="Что слабо" text={item.weak} />
                    <Point Icon={Lightbulb} tone="text-accent" title="Как ответить лучше" text={item.better} />
                  </dl>
                  <div className="mt-4 rounded-xl bg-surface p-4">
                    <p className="text-sm font-semibold text-ink">Пример сильного ответа</p>
                    <p className="mt-1 text-sm leading-relaxed text-ink">{item.example}</p>
                  </div>
                </li>
              );
            })}
          </ol>

          <AfterRating controller={controller} onSaved={onSaved} />
        </>
      )}
    </div>
  );
}

function Point({
  Icon,
  tone,
  title,
  text,
}: {
  Icon: typeof CircleCheck;
  tone: string;
  title: string;
  text: string;
}) {
  return (
    <div className="flex gap-3">
      <Icon aria-hidden className={`mt-0.5 size-5 shrink-0 ${tone}`} />
      <div>
        <dt className="text-sm font-semibold text-ink">{title}</dt>
        <dd className="mt-0.5 leading-relaxed text-ink">{text}</dd>
      </div>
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
  const delta = after - before;

  function save() {
    if (controller.finish(after)) onSaved();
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
      <button type="button" onClick={save} className={button.primary}>
        Сохранить в историю
      </button>
      {saveError ? (
        <p role="alert" className="text-sm text-danger">
          Браузер не дал сохранить историю. Проверьте, не включён ли приватный режим.
        </p>
      ) : null}
    </section>
  );
}
