const FALLBACKS = [
  ["#6b3a2a", "#f3e6d4", "#2c2420"],
  ["#1f3a4c", "#e7eef2", "#c4a574"],
  ["#3f4f3a", "#f4efe4", "#1d241c"],
  ["#5c2e3a", "#f7efe8", "#2a1c20"],
  ["#2f3d32", "#efe6d2", "#8a6a3b"],
  ["#243044", "#f2efe8", "#b85c38"],
  ["#4a4036", "#f6f1e7", "#1f1a17"],
  ["#31463f", "#f3efe6", "#c46b4a"],
];

export function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function fallbackPalette(seed: string): string[] {
  return FALLBACKS[hashString(seed) % FALLBACKS.length] ?? FALLBACKS[0];
}

export function spineWidth(pages: number | null | undefined): number {
  const count = pages && pages > 0 ? pages : 280;
  return Math.max(18, Math.min(46, Math.round(14 + count / 28)));
}

export function readableInk(background: string): string {
  const hex = background.replace("#", "");
  if (hex.length !== 6) return "#f7f1e6";
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const luma = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luma > 0.62 ? "#1f1a17" : "#f7f1e6";
}
