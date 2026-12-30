import { asInt, newId, nowIso, query, queryOne } from "./db";
import { displayRating, normalizeRatingScale } from "./rating-scale";

function dayStamp(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

function yesterdayStamp(date = new Date()): string {
  const prior = new Date(date.getTime() - 24 * 60 * 60 * 1000);
  return prior.toISOString().slice(0, 10);
}

export async function saveReadingSession(userId: string, itemId: string | null, minutes: number, startedAt?: string, pagesRead = 0): Promise<{
  minutes: number;
  streak: number;
  pagesRead: number;
  book: { itemId: string; progressPercent: number; currentPage: number | null; totalPages: number | null } | null;
}> {
  const mins = Math.max(1, Math.min(12 * 60, Math.round(minutes)));
  const pages = Math.max(0, Math.min(2000, Math.round(pagesRead) || 0));
  if (itemId) {
    const item = await queryOne<{ id: string }>("SELECT id FROM library_items WHERE id = ? AND user_id = ?", [itemId, userId]);
    if (!item) {
      const error = new Error("Book not found");
      (error as Error & { status: number }).status = 404;
      throw error;
    }
  }
  const ended = nowIso();
  const started = startedAt && !Number.isNaN(Date.parse(startedAt)) ? startedAt : new Date(Date.now() - mins * 60_000).toISOString();
  await query(
    "INSERT INTO reading_sessions (id, user_id, library_item_id, minutes, pages_read, started_at, ended_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [newId(), userId, itemId, mins, pages, started, ended],
  );

  const user = await queryOne<{ reading_streak: number | null; last_read_on: string | null }>(
    "SELECT reading_streak, last_read_on FROM users WHERE id = ?",
    [userId],
  );
  const today = dayStamp();
  const last = user?.last_read_on ?? null;
  let streak = asInt(user?.reading_streak, 0);
  if (last === today) streak = Math.max(1, streak);
  else if (last === yesterdayStamp()) streak = Math.max(1, streak) + 1;
  else streak = 1;
  await query("UPDATE users SET reading_streak = ?, last_read_on = ? WHERE id = ?", [streak, today, userId]);

  let book = null;
  if (itemId) {
    const row = await queryOne<{ id: string; progress: number; current_page: number | null; total_pages: number | null }>(
      "SELECT id, progress, current_page, total_pages FROM library_items WHERE id = ?",
      [itemId],
    );
    if (row) {
      book = {
        itemId: row.id,
        progressPercent: asInt(row.progress),
        currentPage: row.current_page == null ? null : asInt(row.current_page),
        totalPages: row.total_pages == null ? null : asInt(row.total_pages),
      };
    }
  }
  return { minutes: mins, streak, pagesRead: pages, book };
}

export async function readingStats(userId: string) {
  const year = new Date().getUTCFullYear();
  const user = await queryOne<{ yearly_goal: number | null; reading_streak: number | null; last_read_on: string | null; display_name: string; username: string; rating_scale: string | null }>(
    "SELECT yearly_goal, reading_streak, last_read_on, display_name, username, rating_scale FROM users WHERE id = ?",
    [userId],
  );
  const ratingScale = normalizeRatingScale(user?.rating_scale);
  const finished = await queryOne<{ n: number }>(
    "SELECT COUNT(*) AS n FROM library_items WHERE user_id = ? AND status = 'finished' AND finished_at LIKE ?",
    [userId, `${year}%`],
  );
  const rated = await query<{ stars: number | null; rating: number | null }>(
    "SELECT stars, rating FROM library_items WHERE user_id = ? AND status = 'finished' AND (stars IS NOT NULL OR rating IS NOT NULL)",
    [userId],
  );
  const ratings = rated.map((row) => Number(row.stars ?? row.rating)).filter((value) => Number.isFinite(value) && value > 0);
  const averageStars = ratings.length ? ratings.reduce((sum, value) => sum + value, 0) / ratings.length : null;
  const average = averageStars == null ? null : displayRating(averageStars, ratingScale);
  const top = await queryOne<{ title: string; stars: number | null; rating: number | null; cover_url: string | null }>(
    `SELECT works.title, library_items.stars, library_items.rating, editions.cover_url
     FROM library_items
     JOIN works ON works.id = library_items.work_id
     LEFT JOIN editions ON editions.id = library_items.edition_id
     WHERE library_items.user_id = ? AND library_items.status = 'finished'
     ORDER BY COALESCE(library_items.stars, library_items.rating, 0) DESC, library_items.finished_at DESC
     LIMIT 1`,
    [userId],
  );
  const month = new Date().toISOString().slice(0, 7);
  const monthFinished = await queryOne<{ n: number }>(
    "SELECT COUNT(*) AS n FROM library_items WHERE user_id = ? AND status = 'finished' AND finished_at LIKE ?",
    [userId, `${month}%`],
  );
  const monthRated = await query<{ stars: number | null; rating: number | null }>(
    "SELECT stars, rating FROM library_items WHERE user_id = ? AND status = 'finished' AND finished_at LIKE ? AND (stars IS NOT NULL OR rating IS NOT NULL)",
    [userId, `${month}%`],
  );
  const monthRatings = monthRated.map((row) => Number(row.stars ?? row.rating)).filter((value) => Number.isFinite(value) && value > 0);
  const monthAverageStars = monthRatings.length ? monthRatings.reduce((sum, value) => sum + value, 0) / monthRatings.length : null;
  const monthAverage = monthAverageStars == null ? null : displayRating(monthAverageStars, ratingScale);
  const monthTop = await queryOne<{ title: string; stars: number | null; rating: number | null; cover_url: string | null }>(
    `SELECT works.title, library_items.stars, library_items.rating, editions.cover_url
     FROM library_items
     JOIN works ON works.id = library_items.work_id
     LEFT JOIN editions ON editions.id = library_items.edition_id
     WHERE library_items.user_id = ? AND library_items.status = 'finished' AND library_items.finished_at LIKE ?
     ORDER BY COALESCE(library_items.stars, library_items.rating, 0) DESC, library_items.finished_at DESC
     LIMIT 1`,
    [userId, `${month}%`],
  );
  const monthMinutes = await queryOne<{ n: number }>(
    "SELECT COALESCE(SUM(minutes), 0) AS n FROM reading_sessions WHERE user_id = ? AND ended_at LIKE ?",
    [userId, `${month}%`],
  );
  const yearMinutes = await queryOne<{ n: number }>(
    "SELECT COALESCE(SUM(minutes), 0) AS n FROM reading_sessions WHERE user_id = ? AND ended_at LIKE ?",
    [userId, `${year}%`],
  );
  const owned = await queryOne<{ n: number }>(
    "SELECT COUNT(*) AS n FROM library_items WHERE user_id = ? AND (owned = 1 OR loved = 1)",
    [userId],
  );
  const reading = await queryOne<{ n: number }>(
    "SELECT COUNT(*) AS n FROM library_items WHERE user_id = ? AND status = 'reading'",
    [userId],
  );
  const tropeRows = await query<{ tropes: string | null }>(
    "SELECT tropes FROM library_items WHERE user_id = ? AND status IN ('finished', 'reading', 'dnf')",
    [userId],
  );
  const tropeCounts = new Map<string, number>();
  for (const row of tropeRows) {
    for (const trope of parseTropes(row.tropes)) tropeCounts.set(trope, (tropeCounts.get(trope) ?? 0) + 1);
  }
  const tropes = [...tropeCounts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
  const formatRows = await query<{ format: string | null; n: number }>(
    "SELECT COALESCE(format, 'hardcover') AS format, COUNT(*) AS n FROM library_items WHERE user_id = ? GROUP BY COALESCE(format, 'hardcover')",
    [userId],
  );
  const formats = ["hardcover", "paperback", "kindle", "audiobook", "special_edition"].map((name) => ({
    name,
    count: asInt(formatRows.find((row) => row.format === name)?.n),
  }));
  const formatGroups = [
    { name: "kindle", label: "Kindle / E-book", count: formats.find((item) => item.name === "kindle")?.count ?? 0 },
    { name: "physical", label: "Physical", count: formats.filter((item) => item.name !== "kindle" && item.name !== "audiobook").reduce((sum, item) => sum + item.count, 0) },
    { name: "audio", label: "Audio", count: formats.find((item) => item.name === "audiobook")?.count ?? 0 },
  ];
  const finishedRows = await query<{ finished_at: string | null; total_pages: number | null; page_count: number | null }>(
    `SELECT library_items.finished_at, library_items.total_pages, editions.page_count
     FROM library_items
     LEFT JOIN editions ON editions.id = library_items.edition_id
     WHERE library_items.user_id = ? AND library_items.status = 'finished' AND library_items.finished_at LIKE ?`,
    [userId, `${year}%`],
  );
  const months = Array.from({ length: 12 }, (_, index) => {
    const key = `${year}-${String(index + 1).padStart(2, "0")}`;
    const books = finishedRows.filter((row) => row.finished_at?.startsWith(key));
    return {
      month: key,
      books: books.length,
      pages: books.reduce((sum, row) => sum + asInt(row.total_pages ?? row.page_count), 0),
    };
  });
  const pageTotal = await queryOne<{ n: number }>(
    `SELECT COALESCE(SUM(COALESCE(library_items.total_pages, editions.page_count, 0)), 0) AS n
     FROM library_items
     LEFT JOIN editions ON editions.id = library_items.edition_id
     WHERE library_items.user_id = ? AND library_items.status = 'finished'`,
    [userId],
  );
  const allMinutes = await queryOne<{ n: number }>(
    "SELECT COALESCE(SUM(minutes), 0) AS n FROM reading_sessions WHERE user_id = ?",
    [userId],
  );
  const finishedAll = await queryOne<{ n: number }>(
    "SELECT COUNT(*) AS n FROM library_items WHERE user_id = ? AND status = 'finished'",
    [userId],
  );
  const sessionCount = await queryOne<{ n: number }>(
    "SELECT COUNT(*) AS n FROM reading_sessions WHERE user_id = ?",
    [userId],
  );
  const sessions = asInt(sessionCount?.n);
  const minutesTotal = asInt(allMinutes?.n);
  const pagesTotal = asInt(pageTotal?.n);
  const authorRows = await query<{ authors: string }>(
    `SELECT works.authors
     FROM library_items
     JOIN works ON works.id = library_items.work_id
     WHERE library_items.user_id = ? AND library_items.status = 'finished'`,
    [userId],
  );
  const authorCounts = new Map<string, number>();
  for (const row of authorRows) {
    for (const author of parseJsonAuthors(row.authors)) {
      authorCounts.set(author, (authorCounts.get(author) ?? 0) + 1);
    }
  }
  const favoriteAuthors = [...authorCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 5)
    .map(([name, count]) => ({ name, count }));
  const ratingSpread = [1, 2, 3, 4, 5].map((star) => ({
    star,
    count: ratings.filter((value) => Math.round(value) === star).length,
  }));
  return {
    year,
    month,
    ratingScale,
    displayName: user?.display_name ?? "",
    username: user?.username ?? "",
    yearlyGoal: asInt(user?.yearly_goal, 30),
    finishedThisYear: asInt(finished?.n),
    averageRating: average,
    topBook: top ? { title: top.title, rating: displayRating(Number(top.stars ?? top.rating ?? 0), ratingScale), coverUrl: top.cover_url ?? "" } : null,
    monthFinished: asInt(monthFinished?.n),
    monthAverage,
    monthTop: monthTop ? { title: monthTop.title, rating: displayRating(Number(monthTop.stars ?? monthTop.rating ?? 0), ratingScale), coverUrl: monthTop.cover_url ?? "" } : null,
    monthMinutes: asInt(monthMinutes?.n),
    yearMinutes: asInt(yearMinutes?.n),
    streak: asInt(user?.reading_streak),
    lastReadOn: user?.last_read_on ?? null,
    ownedCount: asInt(owned?.n),
    readingCount: asInt(reading?.n),
    tropes,
    topMood: tropes[0]?.name ?? null,
    formats,
    formatGroups,
    months,
    totalBooks: asInt(finishedAll?.n),
    totalPages: asInt(pageTotal?.n),
    totalMinutes: minutesTotal,
    deeper: {
      sessionCount: sessions,
      averageSessionMinutes: sessions ? Math.round(minutesTotal / sessions) : null,
      pagesPerHour: minutesTotal > 0 ? Math.round((pagesTotal / minutesTotal) * 60) : null,
      favoriteAuthors,
      ratingSpread,
    },
  };
}

function parseJsonAuthors(value: string): string[] {
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string" && item.trim().length > 0) : [];
  } catch {
    return [];
  }
}

function parseTropes(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}
