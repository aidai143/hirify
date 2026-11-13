"use client";

import { ArrowLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toAnswerPairs } from "@/lib/answer-pairs";
import { CHARACTERS } from "@/lib/characters";
import { getPersona } from "@/lib/personas";
import type { HistoryRecord } from "@/lib/types";
import { Bubble } from "./Bubble";
import { ReviewAnswers, ReviewSummary } from "./ReviewCards";
import { button, card, sectionTitle } from "./ui";

const dateFormat = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

type Props = {
  records: HistoryRecord[];
  onStart: () => void;
};

export function HistoryView({ records, onStart }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = openId ? records.find((r) => r.id === openId) : undefined;

  if (open) return <HistoryDetail record={open} onBack={() => setOpenId(null)} />;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-8 lg:px-8 lg:py-10">
      <h1 className={sectionTitle}>История</h1>
      {records.length === 0 ? (
        <div className={`${card} flex flex-col items-start gap-4 p-6`}>
          <p className="text-ink">Здесь появятся пройденные интервью: дата, тип HR и уверенность до и после.</p>
          <button type="button" onClick={onStart} className={button.secondary}>
            Пройти первое интервью
          </button>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {records.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => setOpenId(r.id)}
                aria-label={`Открыть интервью от ${dateFormat.format(new Date(r.date))}`}
                className={`${card} group flex w-full items-start gap-4 p-4 text-left transition-colors duration-200 hover:border-accent ${focus}`}
              >
                <HistorySummary record={r} />
                <ChevronRight
                  aria-hidden
                  className="size-5 shrink-0 self-center text-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-accent"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Avatar({ record, size }: { record: HistoryRecord; size: string }) {
  const persona = getPersona(record.personaId);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- local SVG
    <img
      src={persona.image}
      alt=""
      className={`${size} shrink-0 rounded-full object-cover object-top`}
      style={{ backgroundColor: persona.backdrop }}
    />
  );
}

// Phones: a row under the text, so the text keeps the full card width. Wider screens: a column on the right.
function Confidence({ record, inline = false }: { record: HistoryRecord; inline?: boolean }) {
  const delta = record.confidenceAfter - record.confidenceBefore;
  const tone = delta > 0 ? "bg-good/15 text-good" : delta < 0 ? "bg-danger/15 text-danger" : "bg-surface text-muted";
  const layout = inline
    ? "mt-3 flex items-center gap-2 sm:hidden"
    : "hidden shrink-0 flex-col items-end gap-1 text-right sm:flex";
  return (
    <div className={layout}>
      <p className="text-sm text-muted">Уверенность</p>
      <p
        className="text-lg font-bold tabular-nums text-ink"
        aria-label={`до ${record.confidenceBefore}, после ${record.confidenceAfter}`}
      >
        {record.confidenceBefore} → {record.confidenceAfter}
      </p>
      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${tone}`}>
        {delta > 0 ? `+${delta}` : delta}
      </span>
    </div>
  );
}

function Meta({ record }: { record: HistoryRecord }) {
  return (
    <p className="text-sm text-muted">
      {getPersona(record.personaId).name} · {record.position} · ответов {record.answered} из {record.planLength}
      {record.endedEarly ? " · завершено досрочно" : ""}
    </p>
  );
}

function HistorySummary({ record }: { record: HistoryRecord }) {
  return (
    <>
      <Avatar record={record} size="size-12" />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-muted">
          <time dateTime={record.date}>{dateFormat.format(new Date(record.date))}</time>
        </p>
        <p className="mt-0.5 font-semibold text-ink">{CHARACTERS[record.characterId].label} HR</p>
        <Meta record={record} />
        <p className="mt-2 line-clamp-2 text-sm text-ink">{record.summary}</p>
        <Confidence record={record} inline />
      </div>
      <Confidence record={record} />
    </>
  );
}

function HistoryDetail({ record, onBack }: { record: HistoryRecord; onBack: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const character = CHARACTERS[record.characterId];
  const details = record.details;

  // The list was scrolled; start the opened interview from its top and tell screen readers where we are.
  useEffect(() => {
    rootRef.current?.scrollIntoView({ block: "start" });
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div ref={rootRef} className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-8 lg:px-8 lg:py-10">
      <button type="button" onClick={onBack} className={`${button.quiet} self-start text-muted hover:text-ink`}>
        <ArrowLeft aria-hidden className="size-4" />
        Все интервью
      </button>

      <h1 ref={headingRef} tabIndex={-1} className={`${sectionTitle} outline-none`}>
        Интервью от {dateFormat.format(new Date(record.date))}
      </h1>

      <section aria-label="Тип HR и уверенность" className={`${card} flex items-start gap-4 p-5`}>
        <Avatar record={record} size="size-14" />
        <div className="min-w-0 flex-1">
          <p className="text-xl font-bold text-accent">{character.label} HR</p>
          <p className="mt-0.5 text-sm text-ink">{character.description}</p>
          <div className="mt-2">
            <Meta record={record} />
          </div>
          <Confidence record={record} inline />
        </div>
        <Confidence record={record} />
      </section>

      {details ? (
        <>
          <section aria-label="Переписка" className="flex flex-col gap-3">
            <h2 className="text-xl font-bold text-ink">Переписка</h2>
            <ul className={`${card} flex flex-col gap-3 p-4`}>
              {details.messages.map((m, i) => (
                <Bubble key={i} role={m.role} text={m.text} />
              ))}
            </ul>
          </section>

          <section aria-label="Разбор" className="flex flex-col gap-4">
            <h2 className="text-xl font-bold text-ink">Разбор</h2>
            <ReviewSummary review={details.review} />
            <ReviewAnswers pairs={toAnswerPairs(details)} review={details.review} />
          </section>
        </>
      ) : (
        <>
          <section aria-label="Общий вывод" className="rounded-2xl bg-accent-soft p-5">
            <h2 className="font-semibold text-ink">Общий вывод</h2>
            <p className="mt-2 leading-relaxed text-ink">{record.summary}</p>
          </section>
          <p className="text-sm text-muted">
            Переписка этого интервью не сохранилась: оно пройдено до обновления, после которого История хранит чат
            целиком.
          </p>
        </>
      )}

      <button type="button" onClick={onBack} className={`${button.secondary} self-start`}>
        <ArrowLeft aria-hidden className="size-4" />
        Все интервью
      </button>
    </div>
  );
}
