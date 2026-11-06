// Appearance only. The HR character (friendly/strict/hurried) is picked separately,
// so a face never gives away the interviewer's style.
// Portraits: Open Peeps by Pablo Stanley via DiceBear, CC0 1.0 (dicebear.com/licenses, checked 2026-11-06).
// Placeholders — the team will replace them with AI-generated images in /public/personas/.

export type Persona = {
  id: "aigerim" | "timur" | "olga";
  name: string;
  role: string;
  image: string;
  backdrop: string;
};

export const PERSONAS: readonly Persona[] = [
  {
    id: "aigerim",
    name: "Айгерим Садыкова",
    role: "HR-менеджер",
    image: "/personas/aigerim.svg",
    backdrop: "#d9e2f4",
  },
  {
    id: "timur",
    name: "Тимур Абдыкадыров",
    role: "Рекрутер",
    image: "/personas/timur.svg",
    backdrop: "#dcefe0",
  },
  {
    id: "olga",
    name: "Ольга Викторовна",
    role: "Руководитель отдела подбора",
    image: "/personas/olga.svg",
    backdrop: "#f3dcec",
  },
];

export function getPersona(id: Persona["id"]): Persona {
  const persona = PERSONAS.find((p) => p.id === id);
  if (!persona) throw new Error(`Unknown persona id: ${id}`);
  return persona;
}
