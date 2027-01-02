import { asInt, asString, newId, nowIso, parseJson, query, queryOne } from "./db";
import { isBookFormat, type BookFormat } from "./book-format";
import { resolveDisplayMode, type DisplayMode } from "./flair";

export { BOOK_FORMATS, isBookFormat, type BookFormat } from "./book-format";
import { coverForIsbn } from "./catalog";
import { fallbackPalette } from "./palette";
import { refreshUnlocks } from "./milestones";
import { assertCanAddBook } from "./billing-state";
import { validStoredRating } from "./rating-scale";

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
  progressPercent: number;
  currentPage: number | null;
  currentChapter: number | null;
  totalPages: number | null;
  startedAt: string | null;
  finishedAt: string | null;
  owned: boolean;
  loved: boolean;
  sprayedEdge: string;
  sprayedEdgeColor: string;
  editionTag: string;
  pageTabs: string;
  favoriteSeal: boolean;
  tropes: string[];
  reflection: string;
  notes: string;
  customShelves: string[];
  seriesName: string;
  seriesNumber: number | null;
  seriesTotal: number | null;
  isbn13: string | null;
  pageCount: number | null;
  coverUrl: string;
  customSpineImage: string;
  customEdgesImage: string;
  customCoverImage: string;
  palette: string[];
  publisher: string;
  format: BookFormat;
  asin: string;
  dnfPage: number | null;
  dnfReason: string;
  rereadCount: number;
  rereadDates: string[];
  loanedTo: string;
  loanedAt: string | null;
  placement: { shelfId: string; slotIndex: number; faceOut: boolean; displayMode: DisplayMode; stacked: boolean; stackIds: string[]; roomId: string } | null;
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
  current_page: number | null;
  current_chapter: number | null;
  total_pages: number | null;
  started_at: string | null;
  finished_at: string | null;
  owned: number | null;
  loved: number | null;
  stars: number | null;
  sprayed_edge: string | null;
  sprayed_edge_color: string | null;
  edition_tag: string | null;
  page_tabs: string | null;
  favorite_seal: number | null;
  tropes: string | null;
  reflection: string | null;
  stacked: number | null;
  stack_ids: string | null;
  notes: string;
  custom_shelves: string;
  series_name: string | null;
  series_number: number | null;
  series_total: number | null;
  isbn13: string | null;
  page_count: number | null;
  cover_url: string | null;
  custom_spine_image: string | null;
  custom_edges_image: string | null;
  custom_cover_image: string | null;
  palette: string | null;
  publisher: string | null;
  book_format: string | null;
  asin: string | null;
  dnf_page: number | null;
  dnf_reason: string | null;
  reread_count: number | null;
  reread_dates: string | null;
  loaned_to: string | null;
  loaned_at: string | null;
  shelf_id: string | null;
  slot_index: number | null;
  face_out: number | null;
  display_mode: string | null;
  room_id: string | null;
};

const ITEM_SELECT = `
  SELECT library_items.id AS item_id, works.id AS work_id, library_items.edition_id,
    works.title, works.authors, works.subjects, works.description, works.first_publish_year,
    library_items.status, library_items.rating, library_items.stars, library_items.progress, library_items.current_page, library_items.current_chapter, library_items.total_pages,
    library_items.started_at, library_items.finished_at, library_items.owned, library_items.loved,
    library_items.sprayed_edge, library_items.sprayed_edge_color, library_items.edition_tag, library_items.page_tabs, library_items.favorite_seal, library_items.tropes, library_items.reflection,
    library_items.notes, library_items.custom_shelves, library_items.series_name, library_items.series_number, library_items.series_total,
    editions.isbn13, editions.page_count, editions.cover_url, editions.palette, editions.publisher,
    library_items.custom_spine_image, library_items.custom_edges_image, library_items.custom_cover_image,
    library_items.format AS book_format, library_items.asin, library_items.dnf_page, library_items.dnf_reason,
    library_items.reread_count, library_items.reread_dates, library_items.loaned_to, library_items.loaned_at,
    placements.shelf_id, placements.slot_index, placements.face_out, placements.display_mode, placements.stacked, placements.stack_ids, shelves.room_id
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
    progressPercent: 0,
    currentPage: null,
    currentChapter: null,
    totalPages: null,
    startedAt: null,
    finishedAt: null,
    owned: false,
    loved: false,
    sprayedEdge: book.sprayedEdge,
    sprayedEdgeColor: book.sprayedEdgeColor,
    editionTag: book.editionTag,
    pageTabs: book.pageTabs,
    favoriteSeal: book.favoriteSeal,
    tropes: [],
    reflection: "",
    notes: "",
    customShelves: [],
    dnfPage: null,
    dnfReason: "",
    asin: "",
    rereadCount: 0,
    rereadDates: [],
    loanedTo: "",
    loanedAt: null,
  };
}

export function tourBook(book: BookView): BookView {
  return {
    ...book,
    notes: "",
    reflection: "",
    customShelves: [],
    dnfPage: null,
    dnfReason: "",
    loanedTo: "",
    loanedAt: null,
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
    rating: row.stars == null ? row.rating : Number(row.stars),
    progress: asInt(row.progress),
    progressPercent: asInt(row.progress),
    currentPage: row.current_page == null ? null : asInt(row.current_page),
    currentChapter: row.current_chapter == null ? null : asInt(row.current_chapter),
    totalPages: row.total_pages == null ? (row.page_count == null ? null : asInt(row.page_count)) : asInt(row.total_pages),
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    owned: asInt(row.owned) === 1,
    loved: asInt(row.loved) === 1,
    sprayedEdge: row.sprayed_edge || "none",
    sprayedEdgeColor: row.sprayed_edge_color || "",
    editionTag: row.edition_tag || "standard",
    pageTabs: row.page_tabs || "none",
    favoriteSeal: asInt(row.favorite_seal) === 1,
    tropes: parseJson<string[]>(row.tropes, []),
    reflection: row.reflection ?? "",
    notes: row.notes,
    customShelves: parseJson<string[]>(row.custom_shelves, []),
    seriesName: row.series_name ?? "",
    seriesNumber: row.series_number == null ? null : asInt(row.series_number),
    seriesTotal: row.series_total == null ? null : asInt(row.series_total),
    isbn13: row.isbn13,
    pageCount: row.page_count,
    coverUrl: row.cover_url || (row.isbn13 ? coverForIsbn(row.isbn13) : ""),
    customSpineImage: row.custom_spine_image || "",
    customEdgesImage: row.custom_edges_image || "",
    customCoverImage: row.custom_cover_image || "",
    palette: palette.length ? palette : fallbackPalette(`${row.title}|${authors.join(",")}`),
    publisher: row.publisher ?? "",
    format: isBookFormat(row.book_format ?? "") ? row.book_format as BookFormat : "hardcover",
    asin: row.asin ?? "",
    dnfPage: row.dnf_page == null ? null : asInt(row.dnf_page),
    dnfReason: row.dnf_reason ?? "",
    rereadCount: asInt(row.reread_count),
    rereadDates: parseJson<string[]>(row.reread_dates, []),
    loanedTo: row.loaned_to ?? "",
    loanedAt: row.loaned_at,
    placement:
      row.shelf_id && row.slot_index !== null && row.room_id
        ? {
          shelfId: row.shelf_id,
          slotIndex: asInt(row.slot_index),
          faceOut: resolveDisplayMode(row.display_mode, asInt(row.face_out) === 1) === "face",
          displayMode: resolveDisplayMode(row.display_mode, asInt(row.face_out) === 1),
          stacked: asInt(row.stacked) === 1,
          stackIds: parseJson<string[]>(row.stack_ids, []),
          roomId: row.room_id,
        }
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
  await assertCanAddBook(userId);
  const id = newId();
  const stamp = nowIso();
  const edition = editionId
    ? await queryOne<{ page_count: number | null }>("SELECT page_count FROM editions WHERE id = ?", [editionId])
    : null;
  const finished = status === "finished";
  await query(
    `INSERT INTO library_items (id, user_id, work_id, edition_id, status, rating, progress, current_page, total_pages, started_at, owned, loved, notes, custom_shelves, created_at, updated_at, finished_at)
     VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, 0, '', '[]', ?, ?, ?)`,
    [
      id,
      userId,
      workId,
      editionId,
      status,
      finished ? 100 : 0,
      finished && edition?.page_count ? edition.page_count : null,
      edition?.page_count ?? null,
      status === "reading" ? stamp : null,
      finished ? 1 : 0,
      stamp,
      stamp,
      finished ? stamp : null,
    ],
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
    progressPercent?: number;
    currentPage?: number | null;
    currentChapter?: number | null;
    totalPages?: number | null;
    notes?: string;
    editionId?: string;
    customShelves?: string[];
    owned?: boolean;
    loved?: boolean;
    sprayedEdge?: string;
    sprayedEdgeColor?: string;
    editionTag?: string;
    pageTabs?: string;
    favoriteSeal?: boolean;
    tropes?: string[];
    reflection?: string;
    seriesName?: string;
    seriesNumber?: number | null;
    seriesTotal?: number | null;
    format?: string;
    dnfPage?: number | null;
    dnfReason?: string;
    loanedTo?: string;
    loanedAt?: string | null;
    reread?: boolean;
  },
): Promise<BookView> {
  const current = await queryOne<{
    id: string;
    status: string;
    progress: number;
    current_page: number | null;
    current_chapter: number | null;
    total_pages: number | null;
    started_at: string | null;
    work_id: string;
    finished_at: string | null;
    owned: number;
    loved: number;
    edition_id: string | null;
    format: string | null;
    dnf_page: number | null;
    dnf_reason: string | null;
    reread_count: number | null;
    reread_dates: string | null;
    loaned_to: string | null;
    loaned_at: string | null;
  }>(
    "SELECT id, work_id, status, progress, current_page, current_chapter, total_pages, started_at, finished_at, owned, loved, edition_id, format, dnf_page, dnf_reason, reread_count, reread_dates, loaned_to, loaned_at FROM library_items WHERE id = ? AND user_id = ?",
    [itemId, userId],
  );
  if (!current) {
    const error = new Error("Book not found");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  let status = patch.reread ? "reading" : patch.status ?? current.status;
  const allowed = new Set(["reading", "finished", "want_to_read", "dnf"]);
  if (!allowed.has(status)) {
    const error = new Error("Unknown reading status");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  const editionId = patch.editionId ?? current.edition_id;
  const edition = editionId
    ? await queryOne<{ page_count: number | null }>("SELECT page_count FROM editions WHERE id = ?", [editionId])
    : null;
  const synced = syncProgress({
    progressPercent: patch.progressPercent ?? patch.progress,
    currentPage: patch.currentPage,
    totalPages: patch.totalPages,
    previousPercent: asInt(current.progress),
    previousPage: current.current_page,
    previousTotal: current.total_pages ?? edition?.page_count ?? null,
    pageTouched: patch.currentPage !== undefined,
    percentTouched: patch.progressPercent !== undefined || patch.progress !== undefined,
    totalTouched: patch.totalPages !== undefined,
  });
  if (patch.reread) {
    synced.progressPercent = 0;
    synced.currentPage = 0;
  }
  if (synced.progressPercent > 0 && status === "want_to_read" && patch.status === undefined && !patch.reread) status = "reading";
  if (status === "finished") {
    synced.progressPercent = 100;
    if (synced.totalPages) synced.currentPage = synced.totalPages;
  }
  if (patch.format !== undefined && !isBookFormat(patch.format)) {
    const error = new Error("Unknown book format");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  if (patch.rating !== undefined && patch.rating !== null) {
    if (!validStoredRating(patch.rating)) {
      const error = new Error("Ratings stay on a 5-star scale, in half stars or tenths.");
      (error as Error & { status: number }).status = 400;
      throw error;
    }
  }
  const stamp = nowIso();
  const startedAt = patch.reread ? stamp : status === "reading" || status === "finished" ? current.started_at ?? stamp : current.started_at;
  const finishedAt = status === "finished" ? current.finished_at ?? stamp : status === "reading" || status === "want_to_read" || status === "dnf" ? null : current.finished_at;
  const rereadDates = parseJson<string[]>(current.reread_dates, []);
  const nextRereadCount = patch.reread ? asInt(current.reread_count) + 1 : asInt(current.reread_count);
  const nextRereadDates = patch.reread ? [...rereadDates, stamp].slice(-40) : rereadDates;
  const nextFormat = patch.format && isBookFormat(patch.format) ? patch.format : isBookFormat(current.format ?? "") ? current.format : "hardcover";
  const nextDnfPage = status === "dnf"
    ? patch.dnfPage === undefined ? current.dnf_page ?? synced.currentPage : patch.dnfPage
    : patch.dnfPage === undefined ? current.dnf_page : patch.dnfPage;
  const nextDnfReason = status === "dnf"
    ? (patch.dnfReason ?? current.dnf_reason ?? "").slice(0, 240)
    : patch.dnfReason === undefined ? current.dnf_reason ?? "" : patch.dnfReason.slice(0, 240);
  const nextLoanedTo = patch.loanedTo === undefined ? current.loaned_to ?? "" : patch.loanedTo.trim().slice(0, 80);
  const nextLoanedAt = patch.loanedTo !== undefined
    ? nextLoanedTo ? (patch.loanedAt || current.loaned_at || stamp.slice(0, 10)) : null
    : patch.loanedAt === undefined ? current.loaned_at : patch.loanedAt;
  await query(
    `UPDATE library_items SET
      status = ?,
      rating = COALESCE(?, rating),
      stars = COALESCE(?, stars),
      sprayed_edge = COALESCE(?, sprayed_edge),
      sprayed_edge_color = COALESCE(?, sprayed_edge_color),
      edition_tag = COALESCE(?, edition_tag),
      page_tabs = COALESCE(?, page_tabs),
      favorite_seal = COALESCE(?, favorite_seal),
      tropes = COALESCE(?, tropes),
      reflection = COALESCE(?, reflection),
      progress = ?,
      current_page = ?,
      current_chapter = ?,
      total_pages = ?,
      started_at = ?,
      owned = ?,
      loved = ?,
      notes = COALESCE(?, notes),
      edition_id = COALESCE(?, edition_id),
      custom_shelves = COALESCE(?, custom_shelves),
      series_name = COALESCE(?, series_name),
      series_number = COALESCE(?, series_number),
      series_total = COALESCE(?, series_total),
      format = ?,
      dnf_page = ?,
      dnf_reason = ?,
      reread_count = ?,
      reread_dates = ?,
      loaned_to = ?,
      loaned_at = ?,
      updated_at = ?,
      finished_at = ?
     WHERE id = ? AND user_id = ?`,
    [
      status,
      patch.rating === undefined ? null : patch.rating == null ? null : Math.floor(patch.rating),
      patch.rating === undefined ? null : patch.rating,
      patch.sprayedEdge ?? null,
      patch.sprayedEdgeColor ?? null,
      patch.editionTag ?? null,
      patch.pageTabs ?? null,
      patch.favoriteSeal === undefined ? null : patch.favoriteSeal ? 1 : 0,
      patch.tropes ? JSON.stringify(patch.tropes.slice(0, 8)) : null,
      patch.reflection ?? null,
      synced.progressPercent,
      synced.currentPage,
      patch.currentChapter === undefined ? current.current_chapter : patch.currentChapter == null ? null : Math.max(0, Math.round(patch.currentChapter)),
      synced.totalPages,
      startedAt,
      patch.owned === undefined ? asInt(current.owned) : patch.owned ? 1 : 0,
      patch.loved === undefined ? asInt(current.loved) : patch.loved ? 1 : 0,
      patch.notes ?? null,
      patch.editionId ?? null,
      patch.customShelves ? JSON.stringify(patch.customShelves) : null,
      patch.seriesName === undefined ? null : patch.seriesName.slice(0, 80),
      patch.seriesNumber === undefined ? null : patch.seriesNumber,
      patch.seriesTotal === undefined ? null : patch.seriesTotal,
      nextFormat,
      nextDnfPage,
      nextDnfReason,
      nextRereadCount,
      JSON.stringify(nextRereadDates),
      nextLoanedTo,
      nextLoanedAt,
      stamp,
      finishedAt,
      itemId,
      userId,
    ],
  );
  if (status === "dnf") {
    await query("DELETE FROM placements WHERE library_item_id = ? AND user_id = ?", [itemId, userId]);
  }
  if (patch.rating === null) {
    await query("UPDATE library_items SET rating = NULL, stars = NULL WHERE id = ? AND user_id = ?", [itemId, userId]);
  }
  if (patch.seriesNumber === null) {
    await query("UPDATE library_items SET series_number = NULL WHERE id = ? AND user_id = ?", [itemId, userId]);
  }
  if (patch.seriesTotal === null) {
    await query("UPDATE library_items SET series_total = NULL WHERE id = ? AND user_id = ?", [itemId, userId]);
  }
  await refreshUnlocks(userId);
  const book = await getLibraryItem(userId, itemId);
  if (!book) throw new Error("Book not found");
  if (status === "finished" && current.status !== "finished") {
    const { notifyBuddyFinish } = await import("./buddy");
    await notifyBuddyFinish(userId, current.work_id, book.title);
  }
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

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function syncProgress(input: {
  progressPercent?: number;
  currentPage?: number | null;
  totalPages?: number | null;
  previousPercent: number;
  previousPage: number | null;
  previousTotal: number | null;
  pageTouched: boolean;
  percentTouched: boolean;
  totalTouched: boolean;
}): { progressPercent: number; currentPage: number | null; totalPages: number | null } {
  const totalPages = input.totalTouched
    ? input.totalPages && input.totalPages > 0
      ? Math.round(input.totalPages)
      : null
    : input.previousTotal;
  let progressPercent = input.previousPercent;
  let currentPage = input.previousPage;
  if (input.pageTouched) {
    currentPage = input.currentPage == null ? null : Math.max(0, Math.round(input.currentPage));
    if (currentPage != null && totalPages) {
      currentPage = Math.min(currentPage, totalPages);
      progressPercent = clampPercent((currentPage / totalPages) * 100);
    }
  } else if (input.percentTouched && input.progressPercent !== undefined) {
    progressPercent = clampPercent(input.progressPercent);
    if (totalPages) currentPage = Math.round((progressPercent / 100) * totalPages);
  } else if (input.totalTouched && currentPage != null && totalPages) {
    currentPage = Math.min(currentPage, totalPages);
    progressPercent = clampPercent((currentPage / totalPages) * 100);
  }
  return { progressPercent, currentPage, totalPages };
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
