"use client";

import { Moon, Sun } from "lucide-react";
import { useId, useState } from "react";
import { DEFAULT_SETTINGS, type Settings } from "@/lib/settings";
import { INTERVIEW_LENGTHS, LIMITS } from "@/lib/types";
import { button, card, sectionTitle, segment } from "./ui";

type Props = {
  settings: Settings;
  onChange: (next: Settings) => void;
  historyCount: number;
  onClearHistory: () => void;
  interviewActive: boolean;
};

export function SettingsView({ settings, onChange, historyCount, onClearHistory, interviewActive }: Props) {
  const positionId = useId();
  const [position, setPosition] = useState(settings.position);
  const [confirmClear, setConfirmClear] = useState(false);

  // Empty position falls back to the spec default instead of sending an empty role to HR.
  function commitPosition() {
    const value = position.trim() || DEFAULT_SETTINGS.position;
    setPosition(value);
    if (value !== settings.position) onChange({ ...settings, position: value });
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-8 lg:px-8 lg:py-10">
      <h1 className={sectionTitle}>Настройки</h1>
      {interviewActive ? (
        <p className="text-sm text-muted">Изменения должности и длины применятся к следующему интервью.</p>
      ) : null}

      <section className={`${card} flex flex-col gap-6 p-5 lg:p-6`}>
        <div className="flex flex-col gap-2">
          <label htmlFor={positionId} className="font-semibold text-ink">
            Целевая должность
          </label>
          <input
            id={positionId}
            value={position}
            maxLength={LIMITS.positionChars}
            onChange={(e) => setPosition(e.target.value)}
            onBlur={commitPosition}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            className="min-h-11 rounded-xl border border-line bg-bg px-3 text-ink outline-none focus:border-accent"
          />
          <p className="text-sm text-muted">HR будет считать, что вы пришли на эту позицию.</p>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-semibold text-ink">Длина интервью</legend>
          <div className="flex gap-1 rounded-xl bg-surface p-1">
            {INTERVIEW_LENGTHS.map((length) => (
              <button
                key={length}
                type="button"
                aria-pressed={settings.length === length}
                onClick={() => onChange({ ...settings, length })}
                className={segment(settings.length === length)}
              >
                {length} вопросов
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-semibold text-ink">Тема</legend>
          <div className="flex gap-1 rounded-xl bg-surface p-1">
            {(
              [
                { theme: "light", label: "Светлая", Icon: Sun },
                { theme: "dark", label: "Тёмная", Icon: Moon },
              ] as const
            ).map(({ theme, label, Icon }) => (
              <button
                key={theme}
                type="button"
                aria-pressed={settings.theme === theme}
                onClick={() => onChange({ ...settings, theme })}
                className={segment(settings.theme === theme)}
              >
                <Icon aria-hidden className="size-4" />
                {label}
              </button>
            ))}
          </div>
        </fieldset>
      </section>

      <section className={`${card} flex flex-col items-start gap-3 p-5 lg:p-6`}>
        <h2 className="font-semibold text-ink">История</h2>
        {historyCount === 0 ? (
          <p className="text-sm text-muted">История пуста.</p>
        ) : confirmClear ? (
          <>
            <p className="text-sm text-ink">Удалить все сохранённые интервью ({historyCount})? Отменить это нельзя.</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                }}
                className={button.danger}
              >
                Да, удалить
              </button>
              <button type="button" onClick={() => setConfirmClear(false)} className={button.secondary}>
                Отмена
              </button>
            </div>
          </>
        ) : (
          <button type="button" onClick={() => setConfirmClear(true)} className={button.danger}>
            Очистить историю
          </button>
        )}
      </section>
    </div>
  );
}
