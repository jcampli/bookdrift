export const FREE_REASON_LIMIT = 3;

export const PLUS_BENEFITS = [
  "Unlimited rooms, so every shelf can have its own space",
  "Every seasonal decor pack, included with Bookdrift+",
  "Fandom and fantasy packs, already part of Bookdrift+",
  "Deeper reading stats: pace, favorite authors, and rating spread",
  "A reason on every For You pick, past the free weekly handful",
  "Extra Focus themes for long reading sessions",
] as const;

export const FREE_FOCUS_THEMES = ["lamplight", "rain"] as const;
export const PLUS_FOCUS_THEMES = ["library", "hearth", "midnight"] as const;
export type FocusTheme = (typeof FREE_FOCUS_THEMES)[number] | (typeof PLUS_FOCUS_THEMES)[number];

export function focusThemeAllowed(theme: string, plus: boolean): boolean {
  if ((FREE_FOCUS_THEMES as readonly string[]).includes(theme)) return true;
  return plus && (PLUS_FOCUS_THEMES as readonly string[]).includes(theme);
}
