import { asInt, asString, newId, nowIso, parseJson, query, queryOne } from "./db";
import { coverForIsbn } from "./catalog";
import { fallbackPalette } from "./palette";
import { refreshUnlocks } from "./milestones";

export type BookView = {
  itemId: string;
  workId: string;
  editionId: string | null;
  title: string;
  authors: string[];
  subjects: string[];
  description: string;
  year: number | null;
  status: string;
  rating: number | null;
  progress: number;
  notes: string;
  customShelves: string[];
  isbn13: string | null;
  pageCount: number | null;
  coverUrl: string;
  palette: string[];
  publisher: string;
  placement: { shelfId: string; slotIndex: number; faceOut: boolean; roomId: string } | null;
};

type ItemRow = {
  item_id: string;
  work_id: string;
  edition_id: string | null;
  title: string;
  authors: string;
  subjects: string;
  description: string;
  first_publish_year: number | null;
  status: string;
  rating: number | null;
  progress: number;
  notes: string;
  custom_shelves: string;
  isbn13: string | null;
  page_count: number | null;
  cover_url: string | null;
  palette: string | null;
  publisher: string | null;
  shelf_id: string | null;
  slot_index: number | null;
  face_out: number | null;
  room_id: string | null;
};

const ITEM_SELECT = `
  SELECT library_items.id AS item_id, works.id AS work_id, library_items.edition_id,
    works.title, works.authors, works.subjects, works.description, works.first_publish_year,
    library_items.status, library_items.rating, library_items.progress, library_items.notes, library_items.custom_shelves,
    editions.isbn13, editions.page_count, editions.cover_url, editions.palette, editions.publisher,
    placements.shelf_id, placements.slot_index, placements.face_out, shelves.room_id
  FROM library_items
  JOIN works ON works.id = library_items.work_id
  LEFT JOIN editions ON editions.id = library_items.edition_id
  LEFT JOIN placements ON placements.library_item_id = library_items.id
  LEFT JOIN shelves ON shelves.id = placements.shelf_id
`;

export function publicBook(book: BookView): BookView {
  return {
    ...book,
    status: "",
    rating: null,
    progress: 0,
    notes: "",
    customShelves: [],
  };
}

export function mapBook(row: ItemRow): BookView {
  const authors = parseJson<string[]>(row.authors, []);
  const palette = parseJson<string[]>(row.palette, []);
  return {
    itemId: row.item_id,
    workId: row.work_id,
    editionId: row.edition_id,
    title: row.title,
    authors,
    subjects: parseJson<string[]>(row.subjects, []),
    description: row.description,
    year: row.first_publish_year,
    status: row.status,
    rating: row.rating,
    progress: asInt(row.progress),
    notes: row.notes,
    customShelves: parseJson<string[]>(row.custom_shelves, []),
    isbn13: row.isbn13,
    pageCount: row.page_count,
    coverUrl: row.cover_url || (row.isbn13 ? coverForIsbn(row.isbn13) : ""),
    palette: palette.length ? palette : fallbackPalette(`${row.title}|${authors.join(",")}`),
    publisher: row.publisher ?? "",
    placement:
      row.shelf_id && row.slot_index !== null && row.room_id
        ? { shelfId: row.shelf_id, slotIndex: asInt(row.slot_index), faceOut: asInt(row.face_out) === 1, roomId: row.room_id }
        : null,
  };
}

export async function listLibrary(userId: string): Promise<BookView[]> {
  const rows = await query<ItemRow>(`${ITEM_SELECT} WHERE library_items.user_id = ? ORDER BY works.title`, [userId]);
  return rows.map(mapBook);
}

export async function getLibraryItem(userId: string, itemId: string): Promise<BookView | null> {
  const row = await queryOne<ItemRow>(`${ITEM_SELECT} WHERE library_items.user_id = ? AND library_items.id = ?`, [userId, itemId]);
  return row ? mapBook(row) : null;
}

export async function upsertWork(input: {
  title: string;
  authors: string[];
  subjects?: string[];
  description?: string;
  year?: number | null;
  olKey?: string | null;
  isbn13?: string | null;
  isbn10?: string | null;
  publisher?: string;
  publishedDate?: string;
  pageCount?: number | null;
  coverUrl?: string;
  format?: string;
}): Promise<{ workId: string; editionId: string }> {
  const isbn = input.isbn13?.replace(/[^0-9Xx]/g, "") || null;
  if (isbn) {
    const existing = await queryOne<{ id: string; work_id: string }>("SELECT id, work_id FROM editions WHERE isbn13 = ?", [isbn]);
    if (existing) return { workId: existing.work_id, editionId: existing.id };
  }
  const authorKey = input.authors[0]?.toLowerCase() ?? "";
  const match = await queryOne<{ id: string }>(
    "SELECT id FROM works WHERE lower(title) = lower(?) AND lower(authors) LIKE ?",
    [input.title.trim(), `%${authorKey}%`],
  );
  const workId = match?.id ?? newId();
  if (!match) {
    await query(
      `INSERT INTO works (id, title, subtitle, authors, subjects, description, first_publish_year, ol_key, created_at)
       VALUES (?, ?, '', ?, ?, ?, ?, ?, ?)`,
      [
        workId,
        input.title.trim(),
        JSON.stringify(input.authors),
        JSON.stringify(input.subjects ?? []),
        input.description ?? "",
        input.year ?? null,
        input.olKey ?? null,
        nowIso(),
      ],
    );
  }
  const editionId = newId();
  const cover = input.coverUrl || (isbn ? coverForIsbn(isbn) : "");
  await query(
    `INSERT INTO editions (id, work_id, isbn13, isbn10, publisher, published_date, page_count, cover_url, format, language, palette)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'en', ?)`,
    [
      editionId,
      workId,
      isbn,
      input.isbn10 ?? null,
      input.publisher ?? "",
      input.publishedDate ?? "",
      input.pageCount ?? null,
      cover,
      input.format ?? "",
      JSON.stringify(fallbackPalette(`${input.title}|${input.authors.join(",")}`)),
    ],
  );
  return { workId, editionId };
}

export async function addToLibrary(
  userId: string,
  workId: string,
  editionId: string | null,
  status = "want_to_read",
): Promise<BookView> {
  const existing = await queryOne<{ id: string }>("SELECT id FROM library_items WHERE user_id = ? AND work_id = ?", [userId, workId]);
  if (existing) {
    const book = await getLibraryItem(userId, existing.id);
    if (!book) throw new Error("Library item missing");
    return book;
  }
  const id = newId();
  const stamp = nowIso();
  await query(
    `INSERT INTO library_items (id, user_id, work_id, edition_id, status, rating, progress, notes, custom_shelves, created_at, updated_at, finished_at)
     VALUES (?, ?, ?, ?, ?, NULL, 0, '', '[]', ?, ?, NULL)`,
    [id, userId, workId, editionId, status, stamp, stamp],
  );
  await refreshUnlocks(userId);
  const book = await getLibraryItem(userId, id);
  if (!book) throw new Error("Could not add book");
  return book;
}

export async function updateLibraryItem(
  userId: string,
  itemId: string,
  patch: {
    status?: string;
    rating?: number | null;
    progress?: number;
    notes?: string;
    editionId?: string;
    customShelves?: string[];
  },
): Promise<BookView> {
  const current = await queryOne<{ id: string; status: string }>(
    "SELECT id, status FROM library_items WHERE id = ? AND user_id = ?",
    [itemId, userId],
  );
  if (!current) {
    const error = new Error("Book not found");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  const status = patch.status ?? current.status;
  const allowed = new Set(["reading", "finished", "want_to_read", "dnf"]);
  if (!allowed.has(status)) {
    const error = new Error("Unknown reading status");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  const finishedAt = status === "finished" ? nowIso() : null;
  await query(
    `UPDATE library_items SET
      status = ?,
      rating = COALESCE(?, rating),
      progress = COALESCE(?, progress),
      notes = COALESCE(?, notes),
      edition_id = COALESCE(?, edition_id),
      custom_shelves = COALESCE(?, custom_shelves),
      updated_at = ?,
      finished_at = CASE WHEN ? = 'finished' THEN COALESCE(finished_at, ?) ELSE finished_at END
     WHERE id = ? AND user_id = ?`,
    [
      status,
      patch.rating === undefined ? null : patch.rating,
      patch.progress ?? null,
      patch.notes ?? null,
      patch.editionId ?? null,
      patch.customShelves ? JSON.stringify(patch.customShelves) : null,
      nowIso(),
      status,
      finishedAt,
      itemId,
      userId,
    ],
  );
  if (patch.rating === null) {
    await query("UPDATE library_items SET rating = NULL WHERE id = ? AND user_id = ?", [itemId, userId]);
  }
  await refreshUnlocks(userId);
  const book = await getLibraryItem(userId, itemId);
  if (!book) throw new Error("Book not found");
  return book;
}

export async function editionsForWork(workId: string) {
  return query<{
    id: string;
    isbn13: string | null;
    publisher: string;
    published_date: string;
    page_count: number | null;
    cover_url: string;
    format: string;
  }>("SELECT id, isbn13, publisher, published_date, page_count, cover_url, format FROM editions WHERE work_id = ? ORDER BY published_date", [workId]);
}

export function cleanIsbn(value: string): string {
  return value.replace(/[^0-9Xx]/g, "").toUpperCase();
}

export function isbn13From(value: string): string | null {
  const raw = cleanIsbn(value);
  if (raw.length === 13) return raw;
  if (raw.length !== 10) return null;
  const body = `978${raw.slice(0, 9)}`;
  let sum = 0;
  for (let i = 0; i < 12; i += 1) sum += Number(body[i]) * (i % 2 === 0 ? 1 : 3);
  const check = (10 - (sum % 10)) % 10;
  return `${body}${check}`;
}

export { asString };
