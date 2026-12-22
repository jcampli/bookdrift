import { nowIso, query, queryOne } from "./db";
import { coverForIsbn } from "./catalog";
import { isbn13From, upsertWork } from "./library";

export type SearchHit = {
  title: string;
  authors: string[];
  year: number | null;
  isbn13: string | null;
  coverUrl: string;
  pageCount: number | null;
  publisher: string;
  subjects: string[];
  description: string;
  olKey: string | null;
  source: string;
};

const ALLOWED_HOSTS = new Set([
  "openlibrary.org",
  "covers.openlibrary.org",
  "www.googleapis.com",
  "books.google.com",
]);

async function fetchJson(url: string): Promise<unknown> {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || !ALLOWED_HOSTS.has(parsed.hostname)) {
    throw new Error("Blocked host");
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json", "User-Agent": "Bookdrift/1.0 (bookshelf app)" },
    });
    if (!response.ok) throw new Error(`Upstream ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

async function cached(key: string): Promise<SearchHit[] | null> {
  const row = await queryOne<{ payload: string; fetched_at: string }>(
    "SELECT payload, fetched_at FROM book_cache WHERE cache_key = ?",
    [key],
  );
  if (!row) return null;
  const age = Date.now() - new Date(row.fetched_at).getTime();
  if (age > 1000 * 60 * 60 * 24 * 14) return null;
  try {
    return JSON.parse(row.payload) as SearchHit[];
  } catch {
    return null;
  }
}

async function store(key: string, hits: SearchHit[]): Promise<void> {
  await query(
    `INSERT INTO book_cache (cache_key, payload, fetched_at) VALUES (?, ?, ?)
     ON CONFLICT(cache_key) DO UPDATE SET payload = excluded.payload, fetched_at = excluded.fetched_at`,
    [key, JSON.stringify(hits), nowIso()],
  );
}

function fromOpenLibrary(doc: Record<string, unknown>): SearchHit | null {
  const title = typeof doc.title === "string" ? doc.title : "";
  if (!title) return null;
  const authors = Array.isArray(doc.author_name) ? doc.author_name.filter((item): item is string => typeof item === "string") : [];
  const isbns = Array.isArray(doc.isbn) ? doc.isbn.filter((item): item is string => typeof item === "string") : [];
  const isbn13 = isbns.map((isbn) => isbn13From(isbn)).find((isbn) => isbn && isbn.length === 13) ?? null;
  const coverId = typeof doc.cover_i === "number" ? doc.cover_i : null;
  return {
    title,
    authors,
    year: typeof doc.first_publish_year === "number" ? doc.first_publish_year : null,
    isbn13,
    coverUrl: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : isbn13 ? coverForIsbn(isbn13) : "",
    pageCount: typeof doc.number_of_pages_median === "number" ? doc.number_of_pages_median : null,
    publisher: Array.isArray(doc.publisher) && typeof doc.publisher[0] === "string" ? doc.publisher[0] : "",
    subjects: Array.isArray(doc.subject) ? doc.subject.filter((item): item is string => typeof item === "string").slice(0, 6) : [],
    description: "",
    olKey: typeof doc.key === "string" ? doc.key : null,
    source: "openlibrary",
  };
}

function fromGoogle(item: Record<string, unknown>): SearchHit | null {
  const info = (item.volumeInfo ?? {}) as Record<string, unknown>;
  const title = typeof info.title === "string" ? info.title : "";
  if (!title) return null;
  const identifiers = Array.isArray(info.industryIdentifiers) ? info.industryIdentifiers : [];
  let isbn13: string | null = null;
  for (const identifier of identifiers) {
    if (!identifier || typeof identifier !== "object") continue;
    const record = identifier as { type?: string; identifier?: string };
    if (record.identifier) isbn13 = isbn13From(record.identifier) ?? isbn13;
  }
  const imageLinks = (info.imageLinks ?? {}) as { thumbnail?: string };
  const thumb = imageLinks.thumbnail?.replace("http://", "https://") ?? "";
  return {
    title,
    authors: Array.isArray(info.authors) ? info.authors.filter((author): author is string => typeof author === "string") : [],
    year: typeof info.publishedDate === "string" ? Number(info.publishedDate.slice(0, 4)) || null : null,
    isbn13,
    coverUrl: thumb || (isbn13 ? coverForIsbn(isbn13) : ""),
    pageCount: typeof info.pageCount === "number" ? info.pageCount : null,
    publisher: typeof info.publisher === "string" ? info.publisher : "",
    subjects: Array.isArray(info.categories) ? info.categories.filter((item): item is string => typeof item === "string") : [],
    description: typeof info.description === "string" ? info.description.slice(0, 1200) : "",
    olKey: null,
    source: "google",
  };
}

export async function searchBooks(rawQuery: string): Promise<SearchHit[]> {
  const q = rawQuery.trim().slice(0, 120);
  if (q.length < 2) return [];
  const key = `search:${q.toLowerCase()}`;
  const hit = await cached(key);
  if (hit) return hit;

  const results: SearchHit[] = [];
  try {
    const data = (await fetchJson(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=12`)) as {
      docs?: Record<string, unknown>[];
    };
    for (const doc of data.docs ?? []) {
      const mapped = fromOpenLibrary(doc);
      if (mapped) results.push(mapped);
    }
  } catch {
    // Fall through to Google Books.
  }

  if (results.length < 4) {
    try {
      const data = (await fetchJson(
        `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=8`,
      )) as { items?: Record<string, unknown>[] };
      for (const item of data.items ?? []) {
        const mapped = fromGoogle(item);
        if (mapped) results.push(mapped);
      }
    } catch {
      // Local catalog remains available to the caller.
    }
  }

  const deduped: SearchHit[] = [];
  const seen = new Set<string>();
  for (const result of results) {
    const stamp = `${result.title.toLowerCase()}|${result.authors[0]?.toLowerCase() ?? ""}`;
    if (seen.has(stamp)) continue;
    seen.add(stamp);
    deduped.push(result);
  }
  if (deduped.length) await store(key, deduped);
  return deduped;
}

export async function lookupIsbn(raw: string): Promise<SearchHit | null> {
  const isbn = isbn13From(raw);
  if (!isbn) return null;
  const key = `isbn:${isbn}`;
  const hit = await cached(key);
  if (hit?.[0]) return hit[0];

  try {
    const packed = (await fetchJson(
      `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`,
    )) as Record<string, { title?: string; authors?: { name?: string }[]; number_of_pages?: number; publishers?: { name?: string }[]; cover?: { large?: string }; subjects?: { name?: string }[] }>;
    const record = packed[`ISBN:${isbn}`];
    if (record?.title) {
      const result: SearchHit = {
        title: record.title,
        authors: (record.authors ?? []).map((author) => author.name ?? "").filter(Boolean),
        year: null,
        isbn13: isbn,
        coverUrl: (record.cover?.large ?? coverForIsbn(isbn)).replace("http://", "https://"),
        pageCount: record.number_of_pages ?? null,
        publisher: record.publishers?.[0]?.name ?? "",
        subjects: (record.subjects ?? []).map((subject) => subject.name ?? "").filter(Boolean).slice(0, 6),
        description: "",
        olKey: null,
        source: "openlibrary",
      };
      await store(key, [result]);
      return result;
    }
    const data = (await fetchJson(`https://openlibrary.org/isbn/${isbn}.json`)) as Record<string, unknown>;
    const title = typeof data.title === "string" ? data.title : "";
    if (title) {
      const covers = Array.isArray(data.covers) ? data.covers : [];
      const coverId = typeof covers[0] === "number" ? covers[0] : null;
      const result: SearchHit = {
        title,
        authors: [],
        year: typeof data.publish_date === "string" ? Number(String(data.publish_date).slice(-4)) || null : null,
        isbn13: isbn,
        coverUrl: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : coverForIsbn(isbn),
        pageCount: typeof data.number_of_pages === "number" ? data.number_of_pages : null,
        publisher: Array.isArray(data.publishers) && typeof data.publishers[0] === "string" ? data.publishers[0] : "",
        subjects: [],
        description: "",
        olKey: typeof data.key === "string" ? data.key : null,
        source: "openlibrary",
      };
      const works = Array.isArray(data.works) ? data.works : [];
      const workKey = works[0] && typeof works[0] === "object" ? (works[0] as { key?: string }).key : null;
      if (workKey && workKey.startsWith("/works/")) {
        try {
          const work = (await fetchJson(`https://openlibrary.org${workKey}.json`)) as Record<string, unknown>;
          if (typeof work.description === "string") result.description = work.description.slice(0, 1200);
          else if (work.description && typeof work.description === "object" && "value" in work.description) {
            result.description = String((work.description as { value: string }).value).slice(0, 1200);
          }
        } catch {
          // Description is optional.
        }
      }
      await store(key, [result]);
      return result;
    }
  } catch {
    // Try Google Books next.
  }

  try {
    const data = (await fetchJson(
      `https://www.googleapis.com/books/v1/volumes?q=isbn:${encodeURIComponent(isbn)}`,
    )) as { items?: Record<string, unknown>[] };
    const mapped = data.items?.[0] ? fromGoogle(data.items[0]) : null;
    if (mapped) {
      mapped.isbn13 = isbn;
      await store(key, [mapped]);
      return mapped;
    }
  } catch {
    return null;
  }
  return null;
}

export async function materializeHit(hit: SearchHit): Promise<{ workId: string; editionId: string }> {
  return upsertWork({
    title: hit.title,
    authors: hit.authors.length ? hit.authors : ["Unknown"],
    subjects: hit.subjects,
    description: hit.description,
    year: hit.year,
    olKey: hit.olKey,
    isbn13: hit.isbn13,
    publisher: hit.publisher,
    pageCount: hit.pageCount,
    coverUrl: hit.coverUrl,
  });
}

export async function localCatalogSearch(q: string): Promise<SearchHit[]> {
  const needle = `%${q.trim().toLowerCase()}%`;
  const rows = await query<{
    title: string;
    authors: string;
    subjects: string;
    description: string;
    first_publish_year: number | null;
    ol_key: string | null;
    isbn13: string | null;
    page_count: number | null;
    publisher: string;
    cover_url: string;
  }>(
    `SELECT works.title, works.authors, works.subjects, works.description, works.first_publish_year, works.ol_key,
            editions.isbn13, editions.page_count, editions.publisher, editions.cover_url
     FROM works
     LEFT JOIN editions ON editions.work_id = works.id
     WHERE lower(works.title) LIKE ? OR lower(works.authors) LIKE ?
     LIMIT 12`,
    [needle, needle],
  );
  const seen = new Set<string>();
  const hits: SearchHit[] = [];
  for (const row of rows) {
    if (seen.has(row.title)) continue;
    seen.add(row.title);
    hits.push({
      title: row.title,
      authors: JSON.parse(row.authors) as string[],
      year: row.first_publish_year,
      isbn13: row.isbn13,
      coverUrl: row.cover_url,
      pageCount: row.page_count,
      publisher: row.publisher,
      subjects: JSON.parse(row.subjects) as string[],
      description: row.description,
      olKey: row.ol_key,
      source: "local",
    });
  }
  return hits;
}
