export const REALISTIC_BASE = "/realistic";

export const WOOD_TEXTURES: Record<string, string> = {
  walnut: `${REALISTIC_BASE}/wood-walnut.webp`,
  oak: `${REALISTIC_BASE}/wood-oak.webp`,
  espresso: `${REALISTIC_BASE}/wood-mahogany.webp`,
  lacquer: `${REALISTIC_BASE}/wood-cream.webp`,
  birch: `${REALISTIC_BASE}/wood-cream.webp`,
};

export const WALL_PLASTER = `${REALISTIC_BASE}/wall-plaster.webp`;
export const FLOOR_HARDWOOD = `${REALISTIC_BASE}/floor-hardwood.webp`;
export const BOOK_LINEN = `${REALISTIC_BASE}/book-linen.webp`;

export type RealisticCutout = {
  src: string;
  width: number;
  height: number;
};

const CUTOUTS: Record<string, RealisticCutout> = {
  mug: { src: `${REALISTIC_BASE}/trinket-mug.webp`, width: 36, height: 32 },
  candle: { src: `${REALISTIC_BASE}/trinket-candle.webp`, width: 26, height: 36 },
  snowglobe: { src: `${REALISTIC_BASE}/trinket-snowglobe.webp`, width: 28, height: 38 },
  bookends: { src: `${REALISTIC_BASE}/trinket-bookends.webp`, width: 50, height: 40 },
  "first-spine": { src: `${REALISTIC_BASE}/trinket-bookends.webp`, width: 44, height: 36 },
  stack: { src: `${REALISTIC_BASE}/trinket-stack.webp`, width: 48, height: 34 },
  cat: { src: `${REALISTIC_BASE}/trinket-cat.webp`, width: 26, height: 44 },
  hourglass: { src: `${REALISTIC_BASE}/trinket-hourglass.webp`, width: 22, height: 40 },
  clock: { src: `${REALISTIC_BASE}/trinket-clock.webp`, width: 26, height: 40 },
  garland: { src: `${REALISTIC_BASE}/hang-garland.webp`, width: 268, height: 48 },
  monstera: { src: `${REALISTIC_BASE}/plant-monstera.webp`, width: 78, height: 90 },
  pothos: { src: `${REALISTIC_BASE}/plant-pothos.webp`, width: 72, height: 96 },
  succulent: { src: `${REALISTIC_BASE}/plant-succulent.webp`, width: 52, height: 68 },
  brass: { src: `${REALISTIC_BASE}/lamp-brass.webp`, width: 74, height: 122 },
  ceramic: { src: `${REALISTIC_BASE}/lamp-ceramic.webp`, width: 50, height: 84 },
  wool: { src: `${REALISTIC_BASE}/rug-wool.webp`, width: 228, height: 68 },
  botanical: { src: `${REALISTIC_BASE}/art-botanical.webp`, width: 76, height: 100 },
  starry: { src: `${REALISTIC_BASE}/art-starry.webp`, width: 80, height: 98 },
};

export function woodTexture(style: string): string | null {
  return WOOD_TEXTURES[style] ?? null;
}

export function realisticCutout(id: string): RealisticCutout | null {
  return CUTOUTS[id] ?? null;
}

export function lightingTint(lighting: string): string {
  if (lighting === "night" || lighting === "evening") {
    return "brightness(0.86) saturate(0.9) drop-shadow(3px 6px 4px rgba(0,0,0,0.58))";
  }
  if (lighting === "golden") {
    return "sepia(0.18) saturate(1.1) brightness(1.02) drop-shadow(3px 5px 3px rgba(90,42,12,0.42))";
  }
  return "drop-shadow(2px 4px 2px rgba(40,24,12,0.36))";
}

export function contactShadow(lighting: string): string {
  if (lighting === "night" || lighting === "evening") return "rgba(0,0,0,0.52)";
  if (lighting === "golden") return "rgba(70,32,10,0.42)";
  return "rgba(28,16,8,0.36)";
}

export function lampGlowPoint(kind: string, pos: { x: number; y: number }): { x: number; y: number } {
  if (kind === "brass") return { x: pos.x + 16, y: pos.y - 98 };
  if (kind === "ceramic") return { x: pos.x, y: pos.y - 62 };
  if (kind === "paper") return { x: pos.x, y: pos.y - 62 };
  if (kind === "fairy") return { x: pos.x, y: pos.y + 4 };
  if (kind === "none") return { x: pos.x, y: pos.y };
  return { x: pos.x, y: pos.y - 70 };
}

export function candleGlowPoint(id: string, pos: { x: number; y: number }): { x: number; y: number } {
  if (id === "candle") return { x: pos.x, y: pos.y - 30 };
  return { x: pos.x + 8.5, y: pos.y - 20 };
}
