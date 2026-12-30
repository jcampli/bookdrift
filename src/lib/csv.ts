import { isbn13From } from "./library";
import { starsFromImport } from "./rating-scale";

export type ImportedBook = {
  title: string;
  authors: string[];
  isbn13: string | null;
  rating: number | null;
  status: "reading" | "finished" | "want_to_read" | "dnf";
  shelves: string[];
  notes: string;
  pages: number | null;
  publisher: string;
  year: number | null;
  dateRead: string | null;
  progress?: number | null;
};

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const input = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (quoted) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") {
      cell += char;
    }
  }
  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((entry) => entry.some((value) => value.trim() !== ""));
}

function headerIndex(headers: string[], names: string[]): number {
  const normalized = headers.map((header) => header.trim().toLowerCase());
  for (const name of names) {
    const index = normalized.indexOf(name.toLowerCase());
    if (index >= 0) return index;
  }
  return -1;
}

function cell(row: string[], index: number): string {
  if (index < 0) return "";
  return (row[index] ?? "").trim();
}

function unwrapIsbn(value: string): string {
  return value.replace(/^="/, "").replace(/"$/, "").replace(/^=/, "").trim();
}

function mapStatus(value: string): ImportedBook["status"] {
  const status = value.trim().toLowerCase();
  if (["read", "finished", "completed"].includes(status)) return "finished";
  if (["currently-reading", "currently reading", "reading"].includes(status)) return "reading";
  if (["did-not-finish", "dnf", "abandoned", "did not finish"].includes(status)) return "dnf";
  if (status === "2" || status === "finished") return "finished";
  if (status === "1") return "reading";
  if (status === "0") return "want_to_read";
  return "want_to_read";
}

function splitAuthors(value: string): string[] {
  return value
    .split(/,| and /)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function detectFormat(headers: string[]): "goodreads" | "storygraph" | "fable" | "kobo" | "unknown" {
  const joined = headers.map((header) => header.trim().toLowerCase());
  if (joined.includes("exclusive shelf") || joined.includes("book id")) return "goodreads";
  if (joined.includes("isbn/uid")) return "storygraph";
  if (joined.includes("detailed ratings") || joined.includes("source lists") || joined.includes("emoji reaction") || (joined.includes("reading status") && joined.includes("page count"))) return "fable";
  if (joined.includes("attribution") || joined.includes("___percentread") || joined.includes("readstatus") || joined.includes("datelastread")) return "kobo";
  if (joined.includes("read status")) return "storygraph";
  return "unknown";
}

export function parseLibraryCsv(text: string): { format: string; books: ImportedBook[]; skipped: number } {
  const rows = parseCsv(text);
  if (rows.length < 2) return { format: "unknown", books: [], skipped: 0 };
  const headers = rows[0] ?? [];
  const format = detectFormat(headers);
  const books: ImportedBook[] = [];
  let skipped = 0;

  const titleI = headerIndex(headers, ["Title"]);
  const authorI = headerIndex(headers, ["Author", "Authors", "Attribution"]);
  const extraI = headerIndex(headers, ["Additional Authors", "Contributors"]);
  const isbn13I = headerIndex(headers, ["ISBN13", "ISBN/UID", "ISBN"]);
  const isbnI = headerIndex(headers, ["ISBN"]);
  const ratingI = headerIndex(headers, ["My Rating", "Star Rating", "Rating", "Detailed ratings", "Detailed Ratings"]);
  const shelfI = headerIndex(headers, ["Exclusive Shelf", "Read Status", "Reading status", "Reading Status", "ReadStatus"]);
  const shelvesI = headerIndex(headers, ["Bookshelves", "Tags"]);
  const notesI = headerIndex(headers, ["Private Notes", "Review", "My Review", "Review summary", "Review Summary"]);
  const pagesI = headerIndex(headers, ["Number of Pages", "Page Count", "___NumPages"]);
  const progressI = headerIndex(headers, ["___PercentRead", "Percent Read", "PercentRead"]);
  const publisherI = headerIndex(headers, ["Publisher"]);
  const yearI = headerIndex(headers, ["Original Publication Year", "Year Published"]);
  const dateI = headerIndex(headers, ["Date Read", "Last Date Read"]);

  for (const row of rows.slice(1)) {
    const title = cell(row, titleI);
    if (!title) {
      skipped += 1;
      continue;
    }
    const authors = splitAuthors(cell(row, authorI));
    const extra = cell(row, extraI);
    if (extra) authors.push(...splitAuthors(extra));
    const isbnRaw = unwrapIsbn(cell(row, isbn13I) || cell(row, isbnI));
    const ratingRaw = Number(cell(row, ratingI));
    const pagesRaw = Number(cell(row, pagesI));
    const progressRaw = Number(cell(row, progressI));
    const yearRaw = Number(cell(row, yearI));
    const shelves = cell(row, shelvesI)
      .split(",")
      .map((shelf) => shelf.trim())
      .filter((shelf) => shelf && !["read", "to-read", "currently-reading"].includes(shelf));
    books.push({
      title,
      authors: authors.length ? authors : ["Unknown"],
      isbn13: isbn13From(isbnRaw),
      rating: starsFromImport(ratingRaw),
      status: mapStatus(cell(row, shelfI)),
      shelves,
      notes: cell(row, notesI).slice(0, 2000),
      pages: Number.isFinite(pagesRaw) && pagesRaw > 0 ? pagesRaw : null,
      publisher: cell(row, publisherI),
      year: Number.isFinite(yearRaw) && yearRaw > 0 ? yearRaw : null,
      dateRead: cell(row, dateI) || null,
      progress: Number.isFinite(progressRaw) && progressRaw > 0 ? Math.max(0, Math.min(100, Math.round(progressRaw))) : null,
    });
    if (books.length >= 20000) break;
  }

  return { format, books, skipped };
}
