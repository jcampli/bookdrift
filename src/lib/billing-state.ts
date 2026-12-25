import { asInt, parseJson, query, queryOne } from "./db";
import { DECOR_PACKS } from "./decor-packs";

export { DECOR_PACKS };

export function freeBookLimit(): number {
  const parsed = Number(process.env.FREE_BOOK_LIMIT ?? "20");
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 20;
}

export function freeRoomLimit(): number {
  const parsed = Number(process.env.FREE_ROOM_LIMIT ?? "3");
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 5;
}

export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

export async function billingState(userId: string) {
  const user = await queryOne<{ plan: string | null; decor_packs: string | null }>(
    "SELECT plan, decor_packs FROM users WHERE id = ?",
    [userId],
  );
  const books = await queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM library_items WHERE user_id = ?", [userId]);
  const rooms = await queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM rooms WHERE user_id = ?", [userId]);
  const storedPlan = user?.plan ?? "free";
  const plus = storedPlan === "plus" || storedPlan === "lifetime";
  const packs = plus ? DECOR_PACKS.map((pack) => pack.id) : parseJson<string[]>(user?.decor_packs, []);
  return {
    plan: storedPlan === "lifetime" ? "lifetime" : plus ? "plus" : "free",
    plus,
    bookCount: asInt(books?.n),
    bookLimit: plus ? null : freeBookLimit(),
    roomCount: asInt(rooms?.n),
    roomLimit: plus ? null : freeRoomLimit(),
    packs,
    stripeConfigured: stripeConfigured(),
    previewMode: !stripeConfigured(),
  };
}

export async function assertCanAddBook(userId: string): Promise<void> {
  const state = await billingState(userId);
  if (state.plus || state.bookLimit == null) return;
  if (state.bookCount >= state.bookLimit) {
    const error = new Error(`Free shelves hold ${state.bookLimit} books.`) as Error & { status: number; code: string; limit: number };
    error.status = 402;
    error.code = "BOOK_LIMIT_REACHED";
    error.limit = state.bookLimit;
    throw error;
  }
}

export async function assertCanAddRoom(userId: string): Promise<void> {
  const state = await billingState(userId);
  if (state.plus || state.roomLimit == null) return;
  if (state.roomCount >= state.roomLimit) {
    const error = new Error(`Free accounts can keep ${state.roomLimit} rooms.`) as Error & { status: number; code: string };
    error.status = 402;
    error.code = "ROOM_LIMIT_REACHED";
    throw error;
  }
}

export async function ownedPackItems(userId: string): Promise<Set<string>> {
  const state = await billingState(userId);
  const items = new Set<string>();
  for (const pack of DECOR_PACKS) {
    if (state.packs.includes(pack.id)) pack.items.forEach((item) => items.add(item));
  }
  return items;
}

export async function activatePlus(userId: string): Promise<void> {
  await query("UPDATE users SET plan = 'plus' WHERE id = ? AND plan <> 'lifetime'", [userId]);
}

export async function activateLifetime(userId: string): Promise<void> {
  await query("UPDATE users SET plan = 'lifetime' WHERE id = ?", [userId]);
}

export async function unlockPack(userId: string, packId: string): Promise<void> {
  if (!DECOR_PACKS.some((pack) => pack.id === packId)) {
    const error = new Error("Unknown decor pack.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  const user = await queryOne<{ decor_packs: string | null }>("SELECT decor_packs FROM users WHERE id = ?", [userId]);
  const packs = new Set(parseJson<string[]>(user?.decor_packs, []));
  packs.add(packId);
  await query("UPDATE users SET decor_packs = ? WHERE id = ?", [JSON.stringify([...packs]), userId]);
}

export async function resetFreePlan(userId: string): Promise<void> {
  await query("UPDATE users SET plan = 'free', decor_packs = '[]' WHERE id = ?", [userId]);
}

export function packPriceId(kind: string): string | undefined {
  if (kind === "plus_month") return process.env.STRIPE_PRICE_PLUS_MONTH?.trim();
  if (kind === "plus_year") return process.env.STRIPE_PRICE_PLUS_YEAR?.trim();
  if (kind === "plus_lifetime") return process.env.STRIPE_PRICE_PLUS_LIFETIME?.trim();
  if (kind === "pack_iron_wolf") return process.env.STRIPE_PRICE_PACK_IRON_WOLF?.trim();
  if (kind === "pack_starlit_court") return process.env.STRIPE_PRICE_PACK_STARLIT_COURT?.trim();
  if (kind === "pack_storm_scales") return process.env.STRIPE_PRICE_PACK_STORM_SCALES?.trim();
  if (kind === "pack_ember_stag") return process.env.STRIPE_PRICE_PACK_EMBER_STAG?.trim();
  if (kind === "pack_shire_hearth") return process.env.STRIPE_PRICE_PACK_SHIRE_HEARTH?.trim();
  if (kind === "pack_candlelit_academy") return process.env.STRIPE_PRICE_PACK_CANDLELIT_ACADEMY?.trim();
  if (kind === "pack_sands_moons") return process.env.STRIPE_PRICE_PACK_SANDS_MOONS?.trim();
  if (kind === "pack_crescent_city") return process.env.STRIPE_PRICE_PACK_CRESCENT_CITY?.trim();
  if (kind === "pack_gilded_masquerade") return process.env.STRIPE_PRICE_PACK_GILDED_MASQUERADE?.trim();
  if (kind === "pack_dungeon_loot") return process.env.STRIPE_PRICE_PACK_DUNGEON_LOOT?.trim();
  if (kind === "pack_wolf_buck") return process.env.STRIPE_PRICE_PACK_WOLF_BUCK?.trim();
  if (kind.startsWith("pack_")) return process.env.STRIPE_PRICE_DECOR_PACK?.trim();
  return undefined;
}

export function nativeCheckoutBlocked(request: Request): boolean {
  const platform = (request.headers.get("x-bookdrift-platform") ?? "").trim().toLowerCase();
  return platform === "ios" || platform === "android";
}
