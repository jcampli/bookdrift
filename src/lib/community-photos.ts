import { blockedIds } from "./moderation";
import { newId, nowIso, query, queryOne } from "./db";
import { getLibraryItem, type BookView } from "./library";

export type PhotoKind = "spine" | "edges" | "cover";

export type CommunityPhoto = {
  id: string;
  bookKey: string;
  kind: PhotoKind;
  imageData: string;
  editionLabel: string;
  uploaderUserId: string;
  usesCount: number;
  createdAt: string;
};

const KINDS = new Set<PhotoKind>(["spine", "edges", "cover"]);
const MAX_IMAGE_CHARS = 220_000;

export function isPhotoKind(value: string | null | undefined): value is PhotoKind {
  return Boolean(value && KINDS.has(value as PhotoKind));
}

function cleanToken(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}

export function bookPhotoKeys(input: {
  isbn13?: string | null;
  olKey?: string | null;
  workId?: string | null;
  title?: string | null;
  author?: string | null;
}): string[] {
  const keys: string[] = [];
  const isbn = (input.isbn13 ?? "").replace(/[^0-9Xx]/g, "").toUpperCase();
  if (isbn.length >= 10) keys.push(`isbn:${isbn}`);
  const olKey = (input.olKey ?? "").trim();
  if (olKey) keys.push(`ol:${olKey}`);
  if (input.workId?.trim()) keys.push(`work:${input.workId.trim()}`);
  const title = cleanToken(input.title ?? "");
  const author = cleanToken(input.author ?? "");
  if (title && author) keys.push(`ta:${title}|${author}`);
  return [...new Set(keys)];
}

export function primaryBookKey(keys: string[]): string {
  return keys[0] ?? "";
}

export function cleanImageData(value: string): string {
  const image = value.trim();
  if (!/^data:image\/(jpeg|jpg|png|webp);base64,[a-z0-9+/=\s]+$/i.test(image)) {
    const error = new Error("Upload a JPEG, PNG, or WebP photo.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  if (image.length > MAX_IMAGE_CHARS) {
    const error = new Error("That photo is too large. Try a closer crop.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  return image.replace(/\s+/g, "");
}

function columnFor(kind: PhotoKind): "custom_spine_image" | "custom_edges_image" | "custom_cover_image" {
  if (kind === "edges") return "custom_edges_image";
  if (kind === "cover") return "custom_cover_image";
  return "custom_spine_image";
}

export async function keysForBook(userId: string, itemId: string): Promise<{ book: BookView; keys: string[] }> {
  const book = await getLibraryItem(userId, itemId);
  if (!book) {
    const error = new Error("Book not found");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  const work = await queryOne<{ ol_key: string | null }>("SELECT ol_key FROM works WHERE id = ?", [book.workId]);
  const editions = await query<{ isbn13: string | null }>("SELECT isbn13 FROM editions WHERE work_id = ?", [book.workId]);
  const keys = bookPhotoKeys({
    isbn13: book.isbn13,
    olKey: work?.ol_key,
    workId: book.workId,
    title: book.title,
    author: book.authors[0] ?? "",
  });
  for (const edition of editions) {
    keys.push(...bookPhotoKeys({ isbn13: edition.isbn13 }));
  }
  return { book, keys: [...new Set(keys)] };
}

export async function listCommunityPhotos(userId: string, keys: string[], kind?: PhotoKind | null): Promise<CommunityPhoto[]> {
  if (!keys.length) return [];
  const blocked = await blockedIds(userId);
  const placeholders = keys.map(() => "?").join(", ");
  const rows = await query<{
    id: string;
    book_key: string;
    kind: string;
    image_data: string;
    edition_label: string;
    uploader_user_id: string;
    uses_count: number;
    created_at: string;
  }>(
    `SELECT id, book_key, kind, image_data, edition_label, uploader_user_id, uses_count, created_at
     FROM community_book_photos
     WHERE book_key IN (${placeholders})
     ${kind ? "AND kind = ?" : ""}
     ORDER BY uses_count DESC, created_at DESC
     LIMIT 12`,
    kind ? [...keys, kind] : keys,
  );
  return rows
    .filter((row) => isPhotoKind(row.kind) && !blocked.has(row.uploader_user_id))
    .map((row) => ({
      id: row.id,
      bookKey: row.book_key,
      kind: row.kind as PhotoKind,
      imageData: row.image_data,
      editionLabel: row.edition_label,
      uploaderUserId: row.uploader_user_id,
      usesCount: Number(row.uses_count) || 0,
      createdAt: row.created_at,
    }));
}

export async function applyCopyPhoto(userId: string, itemId: string, kind: PhotoKind, imageData: string): Promise<BookView> {
  await query(`UPDATE library_items SET ${columnFor(kind)} = ?, updated_at = ? WHERE id = ? AND user_id = ?`, [
    imageData,
    nowIso(),
    itemId,
    userId,
  ]);
  const book = await getLibraryItem(userId, itemId);
  if (!book) {
    const error = new Error("Book not found");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  return book;
}

export async function publishCommunityPhoto(input: {
  userId: string;
  keys: string[];
  kind: PhotoKind;
  imageData: string;
  editionLabel?: string;
}): Promise<string> {
  const bookKey = primaryBookKey(input.keys);
  if (!bookKey) {
    const error = new Error("This book needs a title or ISBN before it can be shared.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  const id = newId();
  await query(
    `INSERT INTO community_book_photos (id, book_key, kind, image_data, edition_label, uploader_user_id, uses_count, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
    [id, bookKey, input.kind, input.imageData, (input.editionLabel ?? "").trim().slice(0, 40), input.userId, nowIso()],
  );
  return id;
}

export async function applyCommunityPhoto(userId: string, itemId: string, photoId: string): Promise<BookView> {
  const photo = await queryOne<{ id: string; kind: string; image_data: string; book_key: string }>(
    "SELECT id, kind, image_data, book_key FROM community_book_photos WHERE id = ?",
    [photoId],
  );
  if (!photo || !isPhotoKind(photo.kind)) {
    const error = new Error("Community photo not found.");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  const { keys } = await keysForBook(userId, itemId);
  if (!keys.includes(photo.book_key)) {
    const error = new Error("That photo is for a different book.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  await query("UPDATE community_book_photos SET uses_count = uses_count + 1 WHERE id = ?", [photoId]);
  return applyCopyPhoto(userId, itemId, photo.kind, photo.image_data);
}
