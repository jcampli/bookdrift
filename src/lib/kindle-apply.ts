import { newId, nowIso, query, queryOne } from "./db";
import { addToLibrary, listLibrary, updateLibraryItem, upsertWork } from "./library";
import { localCatalogSearch, materializeHit, searchBooks } from "./search";
import type { KindleClip, KindleParseResult } from "./kindle-import";

export type KindleImportSummary = {
  source: KindleParseResult["source"];
  added: number;
  matched: number;
  skipped: number;
  highlights: number;
  notes: number;
  limitReached: boolean;
  books: { title: string; authors: string[]; status: "added" | "matched" | "skipped"; highlights: number; notes: number }[];
};

function norm(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function sameBook(title: string, authors: string[], otherTitle: string, otherAuthors: string[]): boolean {
  if (norm(title) !== norm(otherTitle)) return false;
  if (!authors.length || !otherAuthors.length) return true;
  return norm(authors[0] ?? "") === norm(otherAuthors[0] ?? "") || norm(otherAuthors.join(" ")).includes(norm(authors[0] ?? ""));
}

async function findExisting(userId: string, title: string, authors: string[], asin: string | null) {
  const books = await listLibrary(userId);
  return books.find((book) => (asin && book.asin && book.asin === asin) || sameBook(title, authors, book.title, book.authors)) ?? null;
}

async function lookupHit(title: string, authors: string[]) {
  const queryText = `${title} ${authors[0] ?? ""}`.trim();
  const local = await localCatalogSearch(queryText);
  if (local[0]) return local[0];
  try {
    const remote = await searchBooks(queryText);
    return remote[0] ?? null;
  } catch {
    return null;
  }
}

async function saveClip(userId: string, itemId: string, clip: KindleClip): Promise<boolean> {
  const body = (clip.kind === "note" ? `Note: ${clip.text}` : clip.text).trim().slice(0, 2000);
  if (!body) return false;
  const existing = await queryOne<{ id: string }>(
    "SELECT id FROM quotes WHERE user_id = ? AND library_item_id = ? AND body = ?",
    [userId, itemId, body],
  );
  if (existing) return false;
  await query(
    "INSERT INTO quotes (id, user_id, library_item_id, body, page, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    [newId(), userId, itemId, body, clip.page, nowIso()],
  );
  return true;
}

export async function previewKindleImport(userId: string, parsed: KindleParseResult): Promise<KindleImportSummary> {
  const books = [];
  for (const book of parsed.books) {
    const existing = await findExisting(userId, book.title, book.authors, book.asin);
    const clips = parsed.clips.filter((clip) => clip.title.toLowerCase() === book.title.toLowerCase());
    books.push({
      title: book.title,
      authors: book.authors,
      status: existing ? "matched" as const : "added" as const,
      highlights: clips.filter((clip) => clip.kind === "highlight").length,
      notes: clips.filter((clip) => clip.kind === "note").length,
    });
  }
  return {
    source: parsed.source,
    added: books.filter((book) => book.status === "added").length,
    matched: books.filter((book) => book.status === "matched").length,
    skipped: parsed.skipped,
    highlights: parsed.clips.filter((clip) => clip.kind === "highlight").length,
    notes: parsed.clips.filter((clip) => clip.kind === "note").length,
    limitReached: false,
    books,
  };
}

export async function applyKindleImport(userId: string, parsed: KindleParseResult): Promise<KindleImportSummary> {
  const summary: KindleImportSummary = {
    source: parsed.source,
    added: 0,
    matched: 0,
    skipped: parsed.skipped,
    highlights: 0,
    notes: 0,
    limitReached: false,
    books: [],
  };

  for (const book of parsed.books) {
    const clips = parsed.clips.filter((clip) => clip.title.toLowerCase() === book.title.toLowerCase());
    let item = await findExisting(userId, book.title, book.authors, book.asin);
    let status: "added" | "matched" | "skipped" = item ? "matched" : "added";
    if (!item) {
      try {
        const hit = await lookupHit(book.title, book.authors);
        const ids = hit
          ? await materializeHit(hit)
          : await upsertWork({ title: book.title, authors: book.authors.length ? book.authors : ["Unknown"] });
        item = await addToLibrary(userId, ids.workId, ids.editionId, "want_to_read");
        await updateLibraryItem(userId, item.itemId, { format: "kindle", owned: true });
        if (book.asin) {
          await query("UPDATE library_items SET asin = ? WHERE id = ? AND user_id = ?", [book.asin, item.itemId, userId]);
        }
        summary.added += 1;
      } catch (error) {
        const code = typeof error === "object" && error && "code" in error ? String((error as { code: unknown }).code) : "";
        if (code === "BOOK_LIMIT_REACHED") summary.limitReached = true;
        status = "skipped";
        summary.skipped += 1;
        summary.books.push({ title: book.title, authors: book.authors, status, highlights: 0, notes: 0 });
        continue;
      }
    } else {
      summary.matched += 1;
      if (book.asin && !item.asin) {
        await query("UPDATE library_items SET asin = ? WHERE id = ? AND user_id = ?", [book.asin, item.itemId, userId]);
      }
    }

    let highlights = 0;
    let notes = 0;
    for (const clip of clips) {
      const saved = await saveClip(userId, item.itemId, clip);
      if (!saved) continue;
      if (clip.kind === "note") notes += 1;
      else highlights += 1;
    }
    summary.highlights += highlights;
    summary.notes += notes;
    summary.books.push({ title: book.title, authors: book.authors, status, highlights, notes });
  }

  return summary;
}
