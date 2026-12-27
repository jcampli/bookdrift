export const EREADER_CASES = ["black", "matcha", "denim", "clear"] as const;
export type EreaderCase = (typeof EREADER_CASES)[number];

export const EREADER_STICKERS = ["star", "moon", "coffee", "leaf", "badge"] as const;
export type EreaderSticker = (typeof EREADER_STICKERS)[number];

export const EREADER_CASE_LABEL: Record<EreaderCase, string> = {
  black: "Black",
  matcha: "Matcha",
  denim: "Denim",
  clear: "Clear",
};

export const EREADER_STICKER_LABEL: Record<EreaderSticker, string> = {
  star: "Star",
  moon: "Crescent moon",
  coffee: "Coffee cup",
  leaf: "Leaf",
  badge: "Bookish badge",
};

export function isEreaderCase(value: string): value is EreaderCase {
  return (EREADER_CASES as readonly string[]).includes(value);
}

export function isEreaderSticker(value: string): value is EreaderSticker {
  return (EREADER_STICKERS as readonly string[]).includes(value);
}

export function sanitizeEreaderStickers(value: unknown): EreaderSticker[] {
  const raw = Array.isArray(value) ? value : [];
  const next: EreaderSticker[] = [];
  for (const item of raw) {
    if (typeof item === "string" && isEreaderSticker(item) && !next.includes(item)) next.push(item);
  }
  return next.slice(0, 5);
}

export function ereaderStandSrc(caseColor: string): string {
  if (caseColor === "matcha" || caseColor === "denim" || caseColor === "clear") {
    return `/realistic/ereader-stand-${caseColor}.webp`;
  }
  return "/realistic/ereader-stand.webp";
}

/** Screen corners as fractions of the stand image: top-left, top-right, bottom-right, bottom-left. */
export const EREADER_SCREEN = [
  [0.268, 0.085],
  [0.854, 0.085],
  [0.800, 0.668],
  [0.204, 0.668],
] as const;
