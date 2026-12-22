import { asString, newId, nowIso, parseJson, query, queryOne } from "./db";
import { refreshUnlocks } from "./milestones";

export type ReleaseView = {
  id: string;
  title: string;
  authors: string[];
  series: string;
  releaseDate: string;
  effectiveDate: string;
  overrideNote: string | null;
  overrideScope: string | null;
  coverUrl: string;
  source: string;
  watched: boolean;
  daysUntil: number;
  released: boolean;
};

function daysBetween(date: string): number {
  const target = new Date(`${date}T00:00:00Z`).getTime();
  const today = new Date();
  const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return Math.round((target - start) / 86400000);
}

export async function listReleasesForUser(userId: string | null): Promise<ReleaseView[]> {
  const rows = await query<{
    id: string;
    title: string;
    authors: string;
    series: string;
    release_date: string;
    cover_url: string;
    source: string;
  }>("SELECT id, title, authors, series, release_date, cover_url, source FROM releases ORDER BY release_date");

  const watches = userId
    ? new Set((await query<{ release_id: string }>("SELECT release_id FROM watches WHERE user_id = ?", [userId])).map((row) => row.release_id))
    : new Set<string>();

  const overrides = await query<{
    release_id: string;
    user_id: string | null;
    release_date: string;
    note: string;
    scope: string;
    created_at: string;
  }>("SELECT release_id, user_id, release_date, note, scope, created_at FROM release_overrides ORDER BY created_at");

  return rows.map((row) => {
    const community = [...overrides].reverse().find((item) => item.release_id === row.id && item.scope === "community");
    const personal = userId
      ? [...overrides].reverse().find((item) => item.release_id === row.id && item.user_id === userId && item.scope === "personal")
      : undefined;
    const chosen = personal ?? community;
    const effectiveDate = chosen?.release_date ?? row.release_date;
    const daysUntil = daysBetween(effectiveDate);
    return {
      id: row.id,
      title: row.title,
      authors: parseJson<string[]>(row.authors, []),
      series: row.series,
      releaseDate: row.release_date,
      effectiveDate,
      overrideNote: chosen?.note ?? null,
      overrideScope: chosen?.scope ?? null,
      coverUrl: row.cover_url,
      source: row.source,
      watched: watches.has(row.id),
      daysUntil,
      released: daysUntil <= 0,
    };
  });
}

export async function watchRelease(userId: string, releaseId: string): Promise<void> {
  const release = await queryOne("SELECT id FROM releases WHERE id = ?", [releaseId]);
  if (!release) {
    const error = new Error("Release not found");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  await query(
    `INSERT INTO watches (id, user_id, release_id, created_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, release_id) DO NOTHING`,
    [newId(), userId, releaseId, nowIso()],
  );
  await refreshUnlocks(userId);
}

export async function unwatchRelease(userId: string, releaseId: string): Promise<void> {
  await query("DELETE FROM watches WHERE user_id = ? AND release_id = ?", [userId, releaseId]);
}

export async function addOverride(input: {
  userId: string;
  releaseId: string;
  releaseDate: string;
  note: string;
  scope: "personal" | "community";
}): Promise<void> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.releaseDate)) {
    const error = new Error("Use a date like 2027-03-02");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  const release = await queryOne("SELECT id FROM releases WHERE id = ?", [input.releaseId]);
  if (!release) {
    const error = new Error("Release not found");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  await query(
    `INSERT INTO release_overrides (id, release_id, user_id, release_date, note, scope, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [newId(), input.releaseId, input.userId, input.releaseDate, input.note.slice(0, 280), input.scope, nowIso()],
  );
}

export async function createManualRelease(input: {
  title: string;
  authors: string[];
  series: string;
  releaseDate: string;
}): Promise<string> {
  const id = newId();
  await query(
    `INSERT INTO releases (id, title, authors, series, release_date, cover_url, source, work_id, isbn13, created_at)
     VALUES (?, ?, ?, ?, ?, '', 'manual', NULL, NULL, ?)`,
    [id, input.title.slice(0, 180), JSON.stringify(input.authors), input.series.slice(0, 120), input.releaseDate, nowIso()],
  );
  return id;
}

export async function followName(userId: string, kind: "author" | "series", name: string): Promise<void> {
  const clean = name.trim().slice(0, 120);
  if (clean.length < 2) {
    const error = new Error("Name is too short");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  await query(
    `INSERT INTO follows (id, user_id, kind, name, external_id, created_at) VALUES (?, ?, ?, ?, '', ?)
     ON CONFLICT(user_id, kind, name) DO NOTHING`,
    [newId(), userId, kind, clean, nowIso()],
  );
}

export async function listFollows(userId: string) {
  return query<{ id: string; kind: string; name: string }>(
    "SELECT id, kind, name FROM follows WHERE user_id = ? ORDER BY kind, name",
    [userId],
  );
}

export async function syncFollowedAuthors(userId: string): Promise<number> {
  const follows = await listFollows(userId);
  let added = 0;
  for (const follow of follows) {
    if (follow.kind !== "author") continue;
    try {
      const url = `https://openlibrary.org/search.json?author=${encodeURIComponent(follow.name)}&limit=8&sort=new`;
      const response = await fetch(url, { headers: { "User-Agent": "Bookdrift/1.0" } });
      if (!response.ok) continue;
      const data = (await response.json()) as { docs?: { title?: string; author_name?: string[]; first_publish_year?: number }[] };
      for (const doc of data.docs ?? []) {
        if (!doc.title || !doc.first_publish_year) continue;
        if (doc.first_publish_year < new Date().getUTCFullYear()) continue;
        const existing = await queryOne("SELECT id FROM releases WHERE lower(title) = lower(?)", [doc.title]);
        if (existing) continue;
        await query(
          `INSERT INTO releases (id, title, authors, series, release_date, cover_url, source, work_id, isbn13, created_at)
           VALUES (?, ?, ?, '', ?, '', 'openlibrary', NULL, NULL, ?)`,
          [
            newId(),
            doc.title,
            JSON.stringify(doc.author_name ?? [follow.name]),
            `${doc.first_publish_year}-01-01`,
            nowIso(),
          ],
        );
        added += 1;
      }
    } catch {
      // Keep going if one author lookup fails.
    }
  }
  return added;
}

export { asString };
