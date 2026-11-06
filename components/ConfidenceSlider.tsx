import { useId } from "react";

type Props = {
  value: number;
  onChange: (value: number) => void;
};

// Self-rated confidence 1–10 (before and after the interview), as in the team's PDF, section 5.
export function ConfidenceSlider({ value, onChange }: Props) {
  const id = useId();
  return (
    <div className="w-full">
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-sm font-medium text-muted">
          Уверенность
        </label>
        <output htmlFor={id} className="text-3xl font-bold tabular-nums text-ink">
          {value}
          <span className="text-base font-medium text-muted"> из 10</span>
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={1}
        max={10}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-4 h-11 w-full cursor-pointer accent-[var(--accent)]"
      />
      <div className="mt-1 flex justify-between text-xs text-muted">
        <span>1 — очень волнуюсь</span>
        <span>10 — полностью уверен(а)</span>
      </div>
    </div>
  );
}
