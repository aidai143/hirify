import { CHARACTERS } from "@/lib/characters";
import { getPersona } from "@/lib/personas";
import type { HistoryRecord } from "@/lib/types";
import { button, card, sectionTitle } from "./ui";

const dateFormat = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

type Props = {
  records: HistoryRecord[];
  onStart: () => void;
};

export function HistoryView({ records, onStart }: Props) {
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
            <HistoryItem key={r.id} record={r} />
          ))}
        </ul>
      )}
    </div>
  );
}

function HistoryItem({ record }: { record: HistoryRecord }) {
  const persona = getPersona(record.personaId);
  const delta = record.confidenceAfter - record.confidenceBefore;
  const deltaTone = delta > 0 ? "bg-good/15 text-good" : delta < 0 ? "bg-danger/15 text-danger" : "bg-surface text-muted";

  return (
    <li className={`${card} flex items-start gap-4 p-4`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- local SVG */}
      <img
        src={persona.image}
        alt=""
        className="size-12 shrink-0 rounded-full object-cover object-top"
        style={{ backgroundColor: persona.backdrop }}
      />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-muted">
          <time dateTime={record.date}>{dateFormat.format(new Date(record.date))}</time>
        </p>
        <p className="mt-0.5 font-semibold text-ink">{CHARACTERS[record.characterId].label} HR</p>
        <p className="text-sm text-muted">
          {persona.name} · {record.position} · ответов {record.answered} из {record.planLength}
          {record.endedEarly ? " · завершено досрочно" : ""}
        </p>
        <p className="mt-2 line-clamp-2 text-sm text-ink">{record.summary}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1 text-right">
        <p className="text-sm text-muted">Уверенность</p>
        <p className="text-lg font-bold tabular-nums text-ink" aria-label={`до ${record.confidenceBefore}, после ${record.confidenceAfter}`}>
          {record.confidenceBefore} → {record.confidenceAfter}
        </p>
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${deltaTone}`}>
          {delta > 0 ? `+${delta}` : delta}
        </span>
      </div>
    </li>
  );
}
