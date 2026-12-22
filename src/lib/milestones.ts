import { asInt, nowIso, query, queryOne } from "./db";
import { TRINKETS } from "./rooms";

const BINGO_LINES = [
  ["winter", "blue-cover", "owned-unread"],
  ["five-star", "under-300", "fantasy-scifi"],
  ["buddy-read", "new-author", "cozy-30"],
  ["winter", "five-star", "buddy-read"],
  ["blue-cover", "under-300", "new-author"],
  ["owned-unread", "fantasy-scifi", "cozy-30"],
  ["winter", "under-300", "cozy-30"],
  ["owned-unread", "under-300", "buddy-read"],
];

function seasonId(date = new Date()): string {
  const month = date.getUTCMonth();
  if (month === 11 || month <= 1) return "winter";
  if (month <= 4) return "spring";
  if (month <= 7) return "summer";
  return "autumn";
}

export async function refreshUnlocks(userId: string): Promise<string[]> {
  const finished = await queryOne<{ n: number }>(
    "SELECT COUNT(*) AS n FROM library_items WHERE user_id = ? AND status = 'finished'",
    [userId],
  );
  const placed = await queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM placements WHERE user_id = ?", [userId]);
  const stars = await queryOne<{ n: number }>(
    "SELECT COUNT(*) AS n FROM library_items WHERE user_id = ? AND COALESCE(stars, rating) >= 5",
    [userId],
  );
  const watches = await queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM watches WHERE user_id = ?", [userId]);
  const imported = await queryOne<{ value: string }>("SELECT value FROM meta WHERE key = ?", [`import:${userId}`]);
  const bingo = await query<{ square_id: string }>("SELECT square_id FROM bingo_progress WHERE user_id = ?", [userId]);
  const stamped = new Set(bingo.map((row) => row.square_id));
  const bingoLine = BINGO_LINES.some((line) => line.every((id) => stamped.has(id)));

  const earned = new Set<string>();
  if (asInt(placed?.n) >= 1) earned.add("first-spine");
  if (asInt(finished?.n) >= 5) earned.add("five-read");
  if (asInt(finished?.n) >= 10) earned.add("ten-read");
  if (asInt(stars?.n) >= 1) earned.add("five-star");
  if (asInt(watches?.n) >= 1) earned.add("watcher");
  if (imported?.value === "1") earned.add("importer");
  if (bingoLine) {
    earned.add("golden-wax-seal");
    earned.add("crystal-snow-lantern");
  }
  earned.add(seasonId());

  const newly: string[] = [];
  for (const id of earned) {
    const existing = await queryOne("SELECT trinket_id FROM unlocks WHERE user_id = ? AND trinket_id = ?", [userId, id]);
    if (!existing) {
      await query("INSERT INTO unlocks (user_id, trinket_id, unlocked_at) VALUES (?, ?, ?)", [userId, id, nowIso()]);
      newly.push(id);
    }
  }
  return newly;
}

export async function listUnlocks(userId: string) {
  await refreshUnlocks(userId);
  const rows = await query<{ trinket_id: string; unlocked_at: string }>(
    "SELECT trinket_id, unlocked_at FROM unlocks WHERE user_id = ?",
    [userId],
  );
  const unlocked = new Map(rows.map((row) => [row.trinket_id, row.unlocked_at]));
  return TRINKETS.map((trinket) => ({
    ...trinket,
    unlocked: trinket.core || unlocked.has(trinket.id),
    unlockedAt: unlocked.get(trinket.id) ?? null,
  }));
}

export async function markImported(userId: string): Promise<void> {
  await query("INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [
    `import:${userId}`,
    "1",
  ]);
  await refreshUnlocks(userId);
}
