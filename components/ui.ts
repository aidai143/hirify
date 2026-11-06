// One class set per UI role, so every button of a kind looks and behaves the same.

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const base = `inline-flex items-center justify-center gap-2 font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${focus}`;

export const button = {
  primary: `${base} min-h-12 rounded-xl bg-accent px-6 text-accent-ink hover:opacity-90`,
  secondary: `${base} min-h-11 rounded-xl border border-line bg-card px-4 text-ink hover:bg-surface`,
  danger: `${base} min-h-11 rounded-xl border border-danger/50 px-4 text-danger hover:bg-danger/10`,
  quiet: `${base} min-h-10 rounded-lg px-2 text-ink hover:bg-surface`,
} as const;

// Segmented control option (settings: length, theme).
export function segment(active: boolean): string {
  return `${base} min-h-11 flex-1 rounded-lg px-3 text-sm ${
    active ? "bg-card text-ink shadow-sm" : "font-medium text-muted hover:text-ink"
  }`;
}

export const card = "rounded-2xl border border-line bg-card";

export const sectionTitle = "text-2xl font-bold text-ink lg:text-3xl";
