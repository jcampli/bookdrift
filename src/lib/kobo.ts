import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { isbn13From } from "./library";
import type { ImportedBook } from "./csv";

function koboStatus(value: unknown): ImportedBook["status"] {
  const status = Number(value);
  if (status === 2) return "finished";
  if (status === 1) return "reading";
  return "want_to_read";
}

export function isSqliteExport(bytes: Uint8Array): boolean {
  const header = Buffer.from(bytes.subarray(0, 16)).toString("utf8");
  return header.startsWith("SQLite format 3");
}

export function parseKoboSqlite(bytes: Uint8Array): { format: string; books: ImportedBook[]; skipped: number } {
  const dir = mkdtempSync(path.join(tmpdir(), "bookdrift-kobo-"));
  const file = path.join(dir, "KoboReader.sqlite");
  writeFileSync(file, bytes);
  const db = new Database(file, { readonly: true, fileMustExist: true });
  try {
    const rows = db.prepare(
      `SELECT Title, Attribution, ISBN, ReadStatus, ___PercentRead, Publisher, ___NumPages, DateLastRead
       FROM content
       WHERE ContentType = 6 OR ContentType = '6'`,
    ).all() as {
      Title: string | null;
      Attribution: string | null;
      ISBN: string | null;
      ReadStatus: number | null;
      ___PercentRead: number | null;
      Publisher: string | null;
      ___NumPages: number | null;
      DateLastRead: string | null;
    }[];
    const books: ImportedBook[] = [];
    let skipped = 0;
    for (const row of rows) {
      const title = (row.Title ?? "").trim();
      if (!title) {
        skipped += 1;
        continue;
      }
      const authors = (row.Attribution ?? "")
        .split(/,| and /)
        .map((part) => part.trim())
        .filter(Boolean);
      const pages = Number(row.___NumPages);
      const progress = Number(row.___PercentRead);
      books.push({
        title,
        authors: authors.length ? authors : ["Unknown"],
        isbn13: isbn13From(row.ISBN ?? ""),
        rating: null,
        status: koboStatus(row.ReadStatus),
        shelves: [],
        notes: "",
        pages: Number.isFinite(pages) && pages > 0 ? pages : null,
        publisher: row.Publisher ?? "",
        year: null,
        dateRead: row.DateLastRead,
        progress: Number.isFinite(progress) && progress > 0 ? Math.max(0, Math.min(100, Math.round(progress))) : null,
      });
      if (books.length >= 20000) break;
    }
    return { format: "kobo", books, skipped };
  } finally {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  }
}
