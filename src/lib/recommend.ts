import { createHash } from "node:crypto";
import { listLibrary, type BookView } from "./library";
import { nowIso, parseJson, query, queryOne } from "./db";
import { materializeHit, searchBooks, type SearchHit } from "./search";
import { formatRating, normalizeRatingScale, type RatingScale } from "./rating-scale";

export type Recommendation = {
  workId: string;
  title: string;
  authors: string[];
  coverUrl: string;
  subjects: string[];
  score: number;
  reason: string;
  reasonLocked?: boolean;
};

export interface Recommender {
  recommend(userId: string, limit?: number): Promise<Recommendation[]>;
}

type Candidate = {
  id: string;
  title: string;
  authors: string;
  subjects: string;
  cover_url: string | null;
};

function fingerprint(shelf: BookView[]): string {
  const stamp = shelf
    .map((book) => `${book.itemId}:${book.rating ?? ""}:${book.status}:${book.loved ? 1 : 0}:${book.tropes.join(",")}:${book.seriesName}`)
    .sort()
    .join("|");
  return createHash("sha1").update(stamp).digest("hex").slice(0, 16);
}

function ownedTitles(shelf: BookView[]): Set<string> {
  return new Set(shelf.map((book) => book.title.trim().toLowerCase()));
}

function starsLabel(book: BookView, scale: RatingScale): string {
  const shown = formatRating(book.rating, scale);
  return scale === "decimal" ? `${shown} out of 10` : `${shown} stars`;
}

export class ShelfRecommender implements Recommender {
  async recommend(userId: string, limit = 12): Promise<Recommendation[]> {
    const shelf = await listLibrary(userId);
    const scaleRow = await queryOne<{ rating_scale: string | null }>("SELECT rating_scale FROM users WHERE id = ?", [userId]);
    const ratingScale = normalizeRatingScale(scaleRow?.rating_scale);
    const cacheKey = `foryou:${userId}:${ratingScale}:${fingerprint(shelf)}`;
    const cached = await queryOne<{ payload: string; fetched_at: string }>(
      "SELECT payload, fetched_at FROM book_cache WHERE cache_key = ?",
      [cacheKey],
    );
    if (cached && Date.now() - new Date(cached.fetched_at).getTime() < 1000 * 60 * 60 * 24) {
      try {
        return (JSON.parse(cached.payload) as Recommendation[]).slice(0, limit);
      } catch {
        // Rebuild a broken cache row.
      }
    }

    const picks = await buildRecommendations(shelf, limit, ratingScale);
    await query(
      `INSERT INTO book_cache (cache_key, payload, fetched_at) VALUES (?, ?, ?)
       ON CONFLICT(cache_key) DO UPDATE SET payload = excluded.payload, fetched_at = excluded.fetched_at`,
      [cacheKey, JSON.stringify(picks), nowIso()],
    );
    return picks;
  }
}

async function buildRecommendations(shelf: BookView[], limit: number, ratingScale: RatingScale): Promise<Recommendation[]> {
  const owned = new Set(shelf.map((book) => book.workId));
  const titles = ownedTitles(shelf);
  const rated = [...shelf].filter((book) => (book.rating ?? 0) >= 4).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  const loved = shelf.filter((book) => book.loved || (book.rating ?? 0) >= 4.5);
  const seeds = (rated.length ? rated : loved.length ? loved : shelf.filter((book) => book.status === "finished")).slice(0, 6);
  const favoriteAuthors = topAuthors(shelf);
  const tropes = topTropes(shelf);
  const series = shelf.map((book) => book.seriesName).filter(Boolean);

  const scored = new Map<string, Recommendation>();
  const candidates = await query<Candidate>(
    `SELECT works.id, works.title, works.authors, works.subjects,
            (SELECT cover_url FROM editions WHERE editions.work_id = works.id LIMIT 1) AS cover_url
     FROM works`,
  );

  for (const candidate of candidates) {
    if (owned.has(candidate.id)) continue;
    const authors = parseJson<string[]>(candidate.authors, []);
    const subjects = parseJson<string[]>(candidate.subjects, []);
    const match = scoreCandidate(candidate.title, authors, subjects, "", seeds, favoriteAuthors, tropes, series, ratingScale);
    if (!match) continue;
    scored.set(candidate.id, {
      workId: candidate.id,
      title: candidate.title,
      authors,
      coverUrl: candidate.cover_url ?? "",
      subjects,
      score: match.score,
      reason: match.reason,
    });
  }

  const queries = [
    ...favoriteAuthors.slice(0, 2).map((author) => ({ q: author, reasonFrom: author })),
    ...tropes.slice(0, 2).map((trope) => ({ q: trope, reasonFrom: trope })),
    ...series.slice(0, 1).map((name) => ({ q: name, reasonFrom: name })),
  ].slice(0, 4);

  for (const item of queries) {
    let hits: SearchHit[] = [];
    try {
      hits = await searchBooks(item.q);
    } catch {
      hits = [];
    }
    for (const hit of hits.slice(0, 4)) {
      if (titles.has(hit.title.trim().toLowerCase())) continue;
      const ids = await materializeHit(hit);
      if (owned.has(ids.workId) || scored.has(ids.workId)) continue;
      const match = scoreCandidate(hit.title, hit.authors, hit.subjects, item.reasonFrom, seeds, favoriteAuthors, tropes, series, ratingScale);
      scored.set(ids.workId, {
        workId: ids.workId,
        title: hit.title,
        authors: hit.authors,
        coverUrl: hit.coverUrl,
        subjects: hit.subjects,
        score: match?.score ?? 4,
        reason: match?.reason ?? fallbackReason(item.reasonFrom, seeds, favoriteAuthors, tropes, series, ratingScale),
      });
    }
  }

  return [...scored.values()]
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .slice(0, limit);
}

function topAuthors(shelf: BookView[]): string[] {
  const counts = new Map<string, number>();
  for (const book of shelf) {
    const weight = book.loved ? 3 : (book.rating ?? 0) >= 4 ? 2 : book.status === "finished" ? 1 : 0;
    if (!weight) continue;
    for (const author of book.authors) counts.set(author, (counts.get(author) ?? 0) + weight);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name);
}

function topTropes(shelf: BookView[]): string[] {
  const counts = new Map<string, number>();
  for (const book of shelf) {
    for (const trope of [...book.tropes, ...book.subjects.slice(0, 2)]) {
      counts.set(trope, (counts.get(trope) ?? 0) + 1);
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name);
}

function scoreCandidate(
  title: string,
  authors: string[],
  subjects: string[],
  hint: string,
  seeds: BookView[],
  favoriteAuthors: string[],
  tropes: string[],
  series: string[],
  ratingScale: RatingScale,
): { score: number; reason: string } | null {
  let score = 0;
  let reason = "";
  const authorSet = new Set(authors.map((author) => author.toLowerCase()));
  const subjectSet = new Set(subjects.map((subject) => subject.toLowerCase()));

  for (const book of seeds) {
    const sharedAuthor = book.authors.find((author) => authorSet.has(author.toLowerCase()));
    if (sharedAuthor) {
      const next = (book.rating ?? 3) + 4;
      if (next > score) {
        score = next;
        reason = book.rating
          ? `Because you rated ${book.title} ${starsLabel(book, ratingScale)}`
          : `Because ${book.title} is by ${sharedAuthor}, a favorite on your shelf`;
      }
    }
    if (book.seriesName && series.includes(book.seriesName) && title.toLowerCase().includes(book.seriesName.toLowerCase().slice(0, 12))) {
      const next = 8;
      if (next > score) {
        score = next;
        reason = `Because you are reading ${book.seriesName}`;
      }
    }
  }

  const favorite = favoriteAuthors.find((author) => authorSet.has(author.toLowerCase()));
  if (favorite && score < 7) {
    score = Math.max(score, 7);
    reason = reason || `Because ${favorite} is one of your favorite authors`;
  }

  const trope = tropes.find((item) => subjectSet.has(item.toLowerCase()) || hint.toLowerCase() === item.toLowerCase());
  if (trope && score < 5) {
    score = Math.max(score, 5);
    reason = reason || `Because you keep coming back to ${trope}`;
  }

  if (!reason && hint) {
    score = Math.max(score, 3);
    reason = fallbackReason(hint, seeds, favoriteAuthors, tropes, series, ratingScale);
  }
  if (score <= 0) return null;
  return { score, reason };
}

function fallbackReason(hint: string, seeds: BookView[], favoriteAuthors: string[], tropes: string[], series: string[], ratingScale: RatingScale): string {
  const seed = seeds.find((book) => book.title === hint || book.authors.includes(hint));
  if (seed?.rating) return `Because you rated ${seed.title} ${starsLabel(seed, ratingScale)}`;
  if (favoriteAuthors.includes(hint)) return `Because ${hint} is one of your favorite authors`;
  if (tropes.includes(hint)) return `Because you keep coming back to ${hint}`;
  if (series.includes(hint)) return `Because you are reading ${hint}`;
  return `Because it sits near books you already rated highly`;
}

export const recommender: Recommender = new ShelfRecommender();
