import type { CharacterId } from "./types";

// Shown to the candidate only after the interview (review screen, history).
export const CHARACTERS: Record<CharacterId, { label: string; description: string }> = {
  friendly: {
    label: "Дружелюбный",
    description: "Тёплый и поддерживающий, задаёт лёгкие уточнения.",
  },
  strict: {
    label: "Строгий",
    description: "Сухой и прямой, требует конкретики и цифр, не хвалит.",
  },
  hurried: {
    label: "Торопливый",
    description: "Говорит коротко, перебивает и торопит: «давайте короче».",
  },
};

export const CHARACTER_IDS = Object.keys(CHARACTERS) as CharacterId[];
