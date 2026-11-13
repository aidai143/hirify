import { CircleAlert, CircleCheck, Lightbulb } from "lucide-react";
import { QUESTION_BANK } from "@/lib/questions";
import type { AnswerPair, Review } from "@/lib/types";
import { card } from "./ui";

// Shared by the live review and the saved interview in History.
export function ReviewSummary({ review }: { review: Review }) {
  return (
    <section aria-label="Общий вывод" className="appear rounded-2xl bg-accent-soft p-5">
      <h2 className="font-semibold text-ink">Общий вывод</h2>
      <p className="mt-2 leading-relaxed text-ink">{review.summary}</p>
      {review.demo ? <p className="mt-3 text-xs text-muted">Демо-разбор: собран по шаблону, без ИИ.</p> : null}
    </section>
  );
}

export function ReviewAnswers({ pairs, review }: { pairs: AnswerPair[]; review: Review }) {
  return (
    <ol className="flex flex-col gap-4">
      {pairs.map((pair, i) => {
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
  );
}

function Point({ Icon, tone, title, text }: { Icon: typeof CircleCheck; tone: string; title: string; text: string }) {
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
