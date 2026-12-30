import { isRoomPet, realisticCutout } from "./realistic";
import { FLOOR_BOTTOM, FLOOR_Y, ROOM_MAX_X, ROOM_MAX_Y, ROOM_MIN_X, ROOM_MIN_Y } from "./room-space";
import { shelfGeometry, shelfSnapSlots, shelfSurfaces, shelfXBounds } from "./shelf-geometry";

export type DecorSurface = "top" | "row0" | "row1" | "ledge" | "floor" | "wall" | "hang" | "stack";

export type DecorPos = {
  x: number;
  y: number;
  surface?: DecorSurface;
};

export type DecorLayout = Record<string, DecorPos>;

export const SHELF_PLANT_IDS = new Set([
  "shelf-pearls", "shelf-fern", "shelf-pothos", "shelf-succulent",
]);

export const SHELF_TRINKET_IDS = new Set([
  "mug", "candle", "globe", "snowglobe", "bookends", "stack", "garland",
  "glow-snowglobe", "hearth-wreath", "cocoa-mug", "velvet-pumpkins", "black-tapers",
  "raven-bookends", "cobweb-lantern", "cider-mug", "knit-throw", "acorn-lamp",
  "pastel-vase", "botanical-press", "hourglass", "clock", "first-spine",
  "golden-wax-seal", "crystal-snow-lantern", "twinkle-lights", "blossom-branch",
  "vinyl", "bust", "shelf-pearls", "shelf-fern", "shelf-pothos", "shelf-succulent",
  "cat", "dog", "corgi",
  "iron-wolf-bust", "gold-blade-bookends", "gilded-laurel", "mars-amber-lantern",
  "curved-slingblade", "howling-wolf-emblem", "martian-house-crests",
  "silver-crescent-crown", "thorny-rose-vine", "starlight-orbs", "celestial-astrolabe",
  "gilded-relic-harp", "gilded-court-mask", "gilded-relic-crown", "starlight-cauldron",
  "starstone-shadow-dagger", "painted-drawer-chest", "cloaked-tea-reader", "obsidian-bat-wings",
  "twin-dragon-bookends", "riders-steel-dagger", "charred-battle-codex", "stormglass-lantern",
  "silver-stag-statue", "obsidian-wyvern", "flaming-gold-greatsword", "emerald-sovereign-amulet",
  "golden-ring-velvet", "elven-leaf-brooch", "wizard-lantern-staff", "hearth-pipe-mug",
  "snowy-owl-spellbooks", "floating-candle-trio", "glowing-potion-vials", "brass-spectacles-quill",
  "ivory-desert-blade", "luminous-spice-vial", "sand-beast-bookends", "brass-desert-compass",
  "eight-pointed-star-relic", "ivory-signal-horn", "obsidian-shadow-wolf", "neon-gold-glass-lantern",
  "crimson-rose-bell-jar", "brass-skeleton-keys", "gold-pocket-watch", "feathered-masquerade-mask",
  "crowned-show-cat", "glowing-loot-chest", "enchanted-iron-gauntlet", "goblin-brew-bomb",
  "grey-wolf-companion", "poison-vials-dagger", "stone-dragon-relic", "jester-bells-crown",
  "ereader-stand",
]);

export const SLEEPING_PET_IDS = new Set(["sleeping-dog", "sleeping-cat"]);

export const WALL_FRAME_IDS = new Set(["art", "frame-2", "frame-3", "frame-4"]);

export const HANGING_TRINKET_IDS = new Set([
  "garland", "pine-garland", "maple-garland",
]);

export const WINDOW_TRINKET_IDS = new Set(["harvest-moon", "garden-window"]);

export const SHELF_SURFACES: { id: DecorSurface; y: number }[] = [
  { id: "top", y: 166 },
  { id: "row0", y: 298 },
  { id: "row1", y: 414 },
  { id: "ledge", y: 538 },
];

export const PLANT_DEFAULT: DecorPos = { x: 52, y: 556, surface: "floor" };
export const RUG_DEFAULT: DecorPos = { x: 195, y: 688, surface: "floor" };
export const ART_DEFAULT: DecorPos = { x: 22, y: 36, surface: "wall" };
export const HANG_DEFAULT: DecorPos = { x: 195, y: 190, surface: "hang" };
export const WINDOW_DEFAULT: DecorPos = { x: 122, y: 22, surface: "wall" };
export const WINDOW_WIDTH = 162;
export const WINDOW_HEIGHT = 128;
export const WALL_LEFT = ROOM_MIN_X + 8;
export const WALL_RIGHT = ROOM_MAX_X - 8;
export const WALL_TOP = ROOM_MIN_Y + 8;
export const WALL_BOTTOM = 544;

export type StackPad = { x: number; y: number; w: number; top: number; bottom: number };

const FLOOR_TRINKET_X = [52, 92, 132, 172, 212, 252, 292, 332];
const SURFACES = new Set<DecorSurface>(["top", "row0", "row1", "ledge", "floor", "wall", "hang", "stack"]);
const ROOM_KEYS = new Set(["plant", "lamp", "rug", "art", "frame-2", "frame-3", "frame-4", "window"]);

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function lampDefault(kind: string): DecorPos {
  if (kind === "fairy") return { x: 196, y: 172, surface: "hang" };
  if (kind === "brass") return { x: 348, y: 552, surface: "floor" };
  return { x: 332, y: 548, surface: "floor" };
}

export function lampGlowCenter(kind: string, pos: DecorPos): { x: number; y: number } {
  if (kind === "brass") return { x: pos.x + 16, y: pos.y - 98 };
  if (kind === "paper") return { x: pos.x, y: pos.y - 62 };
  if (kind === "fairy") return { x: pos.x, y: pos.y + 4 };
  if (kind === "none") return { x: pos.x, y: pos.y };
  if (kind === "ceramic") return { x: pos.x, y: pos.y - 62 };
  return { x: pos.x, y: pos.y - 70 };
}

export function isShelfTrinket(id: string): boolean {
  return SHELF_TRINKET_IDS.has(id) && !HANGING_TRINKET_IDS.has(id);
}

export function isFloorTrinket(id: string): boolean {
  return !isShelfTrinket(id) && !HANGING_TRINKET_IDS.has(id) && !WINDOW_TRINKET_IDS.has(id);
}

export function defaultTrinketPos(id: string, ids: string[]): DecorPos {
  if (HANGING_TRINKET_IDS.has(id)) return { ...HANG_DEFAULT };
  if (id === "harvest-moon") return { x: 318, y: 78, surface: "wall" };
  if (id === "garden-window") return { x: 292, y: 70, surface: "wall" };
  if (SLEEPING_PET_IDS.has(id)) return { x: id === "sleeping-dog" ? 168 : 268, y: id === "sleeping-dog" ? 742 : 728, surface: "floor" };
  if (isShelfTrinket(id)) {
    const shelfIds = ids.filter((item) => isShelfTrinket(item));
    const index = Math.max(0, shelfIds.indexOf(id));
    const x = index < 5 ? 176 + index * 42 : 48 + (index - 5) * 40;
    return { x, y: index < 5 ? 414 : 298, surface: index < 5 ? "row1" : "row0" };
  }
  const floorIds = ids.filter((item) => isFloorTrinket(item));
  const index = Math.max(0, floorIds.indexOf(id));
  const x = FLOOR_TRINKET_X[index] ?? 52 + index * 36;
  return { x, y: 742, surface: "floor" };
}

export function settleFloorPet(id: string, pos: DecorPos): DecorPos {
  if (!isRoomPet(id)) return pos;
  if (pos.surface && pos.surface !== "floor" && !SLEEPING_PET_IDS.has(id)) return pos;
  const cutout = realisticCutout(id, "floor");
  const height = cutout?.height ?? 100;
  const width = cutout?.width ?? 70;
  const minY = FLOOR_Y + height + 10;
  return {
    x: clamp(pos.x, ROOM_MIN_X + width / 2 + 8, ROOM_MAX_X - width / 2 - 8),
    y: clamp(Math.max(pos.y, minY), minY, FLOOR_BOTTOM - 10),
    surface: "floor",
  };
}

export function resolvePos(layout: DecorLayout | undefined, id: string, fallback: DecorPos, shape?: string): DecorPos {
  const saved = layout?.[id];
  const surfaces = shelfSurfaces(shape);
  if (!saved || !Number.isFinite(saved.x) || !Number.isFinite(saved.y)) {
    if (fallback.surface === "hang") return { ...fallback, y: shelfGeometry(shape).hangY };
    if (fallback.surface === "floor") return settleFloorPet(id, fallback);
    const shelf = surfaces.find((item) => item.id === fallback.surface);
    return shelf ? { ...fallback, y: shelf.y } : fallback;
  }
  const surface = saved.surface ?? fallback.surface;
  if (surface === "stack" || surface === "wall" || surface === "floor" || surface === "hang") {
    const next = { x: saved.x, y: saved.y, surface };
    return surface === "floor" ? settleFloorPet(id, next) : next;
  }
  const shelf = surfaces.find((item) => item.id === surface);
  return {
    x: saved.x,
    y: shelf ? shelf.y : saved.y,
    surface,
  };
}

export function sanitizeDecorLayout(value: unknown): DecorLayout {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const entries = Object.entries(value as Record<string, unknown>).slice(0, 48);
  const layout: DecorLayout = {};
  for (const [key, raw] of entries) {
    if (!ROOM_KEYS.has(key) && !/^[a-z0-9-]{1,40}$/.test(key)) continue;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const record = raw as Record<string, unknown>;
    const x = Number(record.x);
    const y = Number(record.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const surface = typeof record.surface === "string" && SURFACES.has(record.surface as DecorSurface)
      ? record.surface as DecorSurface
      : undefined;
    layout[key] = {
      x: Math.round(clamp(x, ROOM_MIN_X, ROOM_MAX_X) * 10) / 10,
      y: Math.round(clamp(y, ROOM_MIN_Y, ROOM_MAX_Y) * 10) / 10,
      ...(surface ? { surface } : {}),
    };
  }
  return layout;
}

function nearestShelf(y: number, shape?: string): { id: DecorSurface; y: number } {
  return shelfSurfaces(shape).reduce((best, surface) => (
    Math.abs(surface.y - y) < Math.abs(best.y - y) ? surface : best
  ));
}

function snapSlotX(x: number, shape?: string): number {
  const slots = shelfSnapSlots(shape);
  const nearest = slots.reduce((best, slot) => (Math.abs(slot - x) < Math.abs(best - x) ? slot : best));
  return Math.abs(nearest - x) <= 10 ? nearest : x;
}

export function clampFloor(x: number, y: number, minY = FLOOR_Y, maxY = FLOOR_BOTTOM - 12): DecorPos {
  return {
    x: clamp(x, ROOM_MIN_X + 18, ROOM_MAX_X - 18),
    y: clamp(y, minY, maxY),
    surface: "floor",
  };
}

export function frameSize(art: string, photo = false): { w: number; h: number } {
  if (photo || art === "photo") return { w: 72, h: 92 };
  const cutout = realisticCutout(art);
  if (cutout) return { w: cutout.width, h: cutout.height };
  return { w: 78, h: 96 };
}

export function wallArtBottom(shape?: string): number {
  return Math.min(WALL_BOTTOM, shelfGeometry(shape).caseTop - 8);
}

export function clampWall(x: number, y: number, size = { w: 78, h: 96 }): DecorPos {
  const maxX = Math.max(WALL_LEFT, WALL_RIGHT - size.w);
  const maxY = Math.max(WALL_TOP, WALL_BOTTOM - size.h);
  return {
    x: clamp(x, WALL_LEFT, maxX),
    y: clamp(y, WALL_TOP, maxY),
    surface: "wall",
  };
}

export function clampWallArt(x: number, y: number, size = { w: 78, h: 96 }, shape?: string): DecorPos {
  const maxX = Math.max(WALL_LEFT, WALL_RIGHT - size.w);
  const maxY = Math.max(WALL_TOP, wallArtBottom(shape) - size.h);
  return {
    x: clamp(x, WALL_LEFT, maxX),
    y: clamp(y, WALL_TOP, maxY),
    surface: "wall",
  };
}

export function clampWindow(x: number, y: number): DecorPos {
  return {
    x: clamp(x, ROOM_MIN_X + 4, ROOM_MAX_X - WINDOW_WIDTH - 4),
    y: clamp(y, ROOM_MIN_Y + 4, 280),
    surface: "wall",
  };
}

function overlaps(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function separateFromWindow(
  pos: DecorPos,
  size: { w: number; h: number },
  windowPos: { x: number; y: number } | null,
  shape?: string,
): DecorPos {
  const placed = clampWallArt(pos.x, pos.y, size, shape);
  if (!windowPos) return placed;
  const clear = (candidate: DecorPos) => !overlaps(
    candidate.x,
    candidate.y,
    size.w,
    size.h,
    windowPos.x,
    windowPos.y,
    WINDOW_WIDTH,
    WINDOW_HEIGHT,
  );
  if (clear(placed)) return placed;
  const gap = 12;
  const candidates: DecorPos[] = [
    clampWallArt(windowPos.x - size.w - gap, placed.y, size, shape),
    clampWallArt(windowPos.x + WINDOW_WIDTH + gap, placed.y, size, shape),
    clampWallArt(placed.x, windowPos.y - size.h - gap, size, shape),
    clampWallArt(placed.x, windowPos.y + WINDOW_HEIGHT + gap, size, shape),
  ].filter(clear);
  const maxX = Math.max(WALL_LEFT, WALL_RIGHT - size.w);
  const maxY = Math.max(WALL_TOP, wallArtBottom(shape) - size.h);
  for (let y = WALL_TOP; y <= maxY; y += 8) {
    for (let x = WALL_LEFT; x <= maxX; x += 8) {
      const candidate = clampWallArt(x, y, size, shape);
      if (clear(candidate)) candidates.push(candidate);
    }
  }
  if (!candidates.length) return placed;
  candidates.sort((a, b) => Math.hypot(a.x - placed.x, a.y - placed.y) - Math.hypot(b.x - placed.x, b.y - placed.y));
  return candidates[0];
}

export function separateWindowFromArt(
  pos: DecorPos,
  frames: { x: number; y: number; w: number; h: number }[],
): DecorPos {
  let next = clampWindow(pos.x, pos.y);
  for (let step = 0; step < 8; step += 1) {
    const hit = frames.find((frame) => overlaps(next.x, next.y, WINDOW_WIDTH, WINDOW_HEIGHT, frame.x, frame.y, frame.w, frame.h));
    if (!hit) return next;
    const gap = 8;
    const options = [
      clampWindow(hit.x - WINDOW_WIDTH - gap, next.y),
      clampWindow(hit.x + hit.w + gap, next.y),
      clampWindow(next.x, hit.y - WINDOW_HEIGHT - gap),
      clampWindow(next.x, hit.y + hit.h + gap),
    ].filter((candidate) => !frames.some((frame) => overlaps(
      candidate.x,
      candidate.y,
      WINDOW_WIDTH,
      WINDOW_HEIGHT,
      frame.x,
      frame.y,
      frame.w,
      frame.h,
    )));
    if (!options.length) return next;
    options.sort((a, b) => Math.hypot(a.x - next.x, a.y - next.y) - Math.hypot(b.x - next.x, b.y - next.y));
    next = options[0];
  }
  return next;
}

function galleryFrames(
  room: { gallery?: { id: string; art: string; photo?: string }[]; decorLayout?: DecorLayout; shelfShape?: string },
  windowPos: { x: number; y: number } | null,
): { x: number; y: number; w: number; h: number }[] {
  return (room.gallery ?? []).map((frame) => {
    const size = frameSize(frame.art, Boolean(frame.photo) || frame.art === "photo");
    const saved = room.decorLayout?.[frame.id] ?? (frame.id === "art" ? ART_DEFAULT : frameDefault(frame.id));
    const pos = separateFromWindow(saved, size, windowPos, room.shelfShape);
    return { x: pos.x, y: pos.y, w: size.w, h: size.h };
  });
}

export function canSitOnStack(id: string): boolean {
  if (id === "stack" || id === "bookends" || id === "raven-bookends" || id === "first-spine") return false;
  if (id === "plant" || SHELF_PLANT_IDS.has(id)) return true;
  return isShelfTrinket(id);
}

export function stackUnder(x: number, y: number, stacks: StackPad[]): StackPad | null {
  let best: StackPad | null = null;
  let bestDist = Infinity;
  for (const stack of stacks) {
    const withinX = Math.abs(x - stack.x) <= stack.w / 2 + 10;
    const withinY = y >= stack.top - 36 && y <= stack.bottom + 18;
    if (!withinX || !withinY) continue;
    const dist = Math.abs(x - stack.x) + Math.abs(y - stack.top);
    if (dist < bestDist) {
      best = stack;
      bestDist = dist;
    }
  }
  return best;
}

export function frameDefault(id: string): DecorPos {
  if (id === "frame-2") return { x: 318, y: 36, surface: "wall" };
  if (id === "frame-3") return { x: -80, y: 176, surface: "wall" };
  if (id === "frame-4") return { x: 400, y: 176, surface: "wall" };
  return { ...ART_DEFAULT };
}

export function snapShelf(x: number, y: number, shape?: string): DecorPos {
  const surface = nearestShelf(y, shape);
  const bounds = shelfXBounds(shape, surface.y);
  return {
    x: clamp(snapSlotX(x, shape), bounds.min, bounds.max),
    y: surface.y,
    surface: surface.id,
  };
}

export function placeDecor(
  id: string,
  x: number,
  y: number,
  room: { lamp: string; shelfShape?: string; windowView?: string; decorLayout?: DecorLayout; gallery?: { id: string; art: string; photo?: string }[] },
  stacks: StackPad[] = [],
  pointer?: { x: number; y: number },
): DecorPos {
  const shape = room.shelfShape;
  const windowPos = room.windowView && room.windowView !== "none"
    ? resolvePos(room.decorLayout, "window", WINDOW_DEFAULT, shape)
    : null;
  if (id === "window") {
    return separateWindowFromArt(clampWindow(x, y), galleryFrames(room, null));
  }
  if (id === "art" || WALL_FRAME_IDS.has(id)) {
    const frame = room.gallery?.find((item) => item.id === id);
    return separateFromWindow(
      { x, y, surface: "wall" },
      frameSize(frame?.art ?? "botanical", Boolean(frame?.photo) || frame?.art === "photo"),
      windowPos,
      shape,
    );
  }
  if (id === "rug") return { x: clamp(x, ROOM_MIN_X + 150, ROOM_MAX_X - 150), y: clamp(y, 568, FLOOR_BOTTOM - 48), surface: "floor" };
  if (canSitOnStack(id)) {
    const stack = stackUnder(x, y, stacks) ?? (pointer ? stackUnder(pointer.x, pointer.y, stacks) : null);
    if (stack) return { x: stack.x, y: stack.top, surface: "stack" };
  }
  if (id === "plant") {
    if (y < 545) return snapShelf(x, y, shape);
    return clampFloor(x, y, 556, FLOOR_BOTTOM - 12);
  }
  if (SLEEPING_PET_IDS.has(id)) return settleFloorPet(id, clampFloor(x, y, 556, FLOOR_BOTTOM - 12));
  if (id === "lamp") {
    if (room.lamp === "fairy") {
      return { x: clamp(x, ROOM_MIN_X + 36, ROOM_MAX_X - 36), y: clamp(y, 150, 214), surface: "hang" };
    }
    return clampFloor(x, y, 540, FLOOR_BOTTOM - 16);
  }
  if (HANGING_TRINKET_IDS.has(id)) {
    const hangY = shelfGeometry(shape).hangY;
    return { x: clamp(x, 36, 354), y: clamp(y, hangY - 28, hangY + 28), surface: "hang" };
  }
  if (WINDOW_TRINKET_IDS.has(id)) return clampWallArt(x, y, { w: 56, h: 56 }, shape);
  if (isShelfTrinket(id)) {
    if (y >= 545) return settleFloorPet(id, clampFloor(x, y));
    return snapShelf(x, y, shape);
  }
  if (y < 545) return snapShelf(x, y, shape);
  return settleFloorPet(id, clampFloor(x, y));
}
