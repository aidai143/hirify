import { Bot } from "lucide-react";
import type { Persona } from "@/lib/personas";

export type HrStatus = "listening" | "typing" | "thinking";

const STATUS_LABEL: Record<HrStatus, string> = {
  listening: "слушает",
  typing: "печатает",
  thinking: "думает",
};

type Props = {
  persona: Persona;
  status: HrStatus;
};

// Right half: the "video call" tile. On narrow screens it collapses into a compact strip above the chat.
export function PersonaPanel({ persona, status }: Props) {
  const isTyping = status === "typing";

  return (
    <section
      aria-label="Собеседник"
      className="relative flex h-40 shrink-0 overflow-hidden border-b border-line lg:h-full lg:border-b-0 lg:border-l"
      style={{ backgroundColor: persona.backdrop }}
    >
      {/* Dims the pastel backdrop in dark theme without a second set of colors. */}
      <div
        className="pointer-events-none absolute inset-0 bg-black"
        style={{ opacity: "var(--stage-dim)" }}
      />

      <div className="relative flex w-full items-end justify-end pr-2 lg:justify-center lg:pr-0">
        {/* eslint-disable-next-line @next/next/no-img-element -- local SVG, next/image adds nothing here */}
        <img
          src={persona.image}
          alt={`Портрет: ${persona.name}`}
          className="breathe h-full w-auto max-w-[45%] object-contain object-bottom lg:h-[72%] lg:max-w-[88%]"
        />
      </div>

      <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-card/90 px-3 py-1.5 text-xs font-medium text-ink shadow-sm lg:right-6 lg:top-6 lg:text-sm">
        <Bot aria-hidden className="size-4 text-accent" />
        ИИ-ассистент
      </div>

      <div className="absolute bottom-3 left-3 flex max-w-[calc(55%-0.75rem)] flex-col items-start gap-2 rounded-2xl bg-card/90 px-3 py-2 shadow-sm sm:max-w-[calc(100%-1.5rem)] sm:flex-row sm:items-center sm:gap-3 lg:bottom-6 lg:left-6 lg:px-4 lg:py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink lg:text-base">{persona.name}</p>
          <p className="truncate text-xs text-muted lg:text-sm">{persona.role}</p>
        </div>
        <div
          className="flex shrink-0 items-center gap-2 rounded-full border border-line px-2.5 py-1 text-xs text-ink"
          role="status"
          aria-live="polite"
        >
          {isTyping ? (
            <span aria-hidden className="flex h-3 items-end gap-0.5">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="speaking-bar block h-3 w-[3px] rounded-full bg-accent"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </span>
          ) : (
            <span
              aria-hidden
              className={`size-2 rounded-full ${status === "thinking" ? "bg-amber-500" : "bg-accent"}`}
            />
          )}
          {STATUS_LABEL[status]}
        </div>
      </div>
    </section>
  );
}
