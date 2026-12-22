import { newId, nowIso, query, queryOne } from "./db";

export type NoteKind = "character" | "world" | "plot";

export type BookNote = {
  id: string;
  bookItemId: string;
  kind: NoteKind;
  name: string;
  note: string;
  createdAt: string;
};

const KINDS = new Set<NoteKind>(["character", "world", "plot"]);

export function isNoteKind(value: string): value is NoteKind {
  return KINDS.has(value as NoteKind);
}

export async function listNotes(userId: string, bookItemId: string): Promise<BookNote[]> {
  const rows = await query<{ id: string; book_item_id: string; kind: string; name: string; note: string; created_at: string }>(
    "SELECT id, book_item_id, kind, name, note, created_at FROM book_notes WHERE user_id = ? AND book_item_id = ? ORDER BY created_at",
    [userId, bookItemId],
  );
  return rows.map((row) => ({
    id: row.id,
    bookItemId: row.book_item_id,
    kind: isNoteKind(row.kind) ? row.kind : "character",
    name: row.name,
    note: row.note,
    createdAt: row.created_at,
  }));
}

export async function addNote(userId: string, input: { bookItemId: string; kind: string; name: string; note: string }): Promise<BookNote> {
  const book = await queryOne<{ id: string }>("SELECT id FROM library_items WHERE id = ? AND user_id = ?", [input.bookItemId, userId]);
  if (!book) {
    const error = new Error("Book not found");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  if (!isNoteKind(input.kind)) {
    const error = new Error("Notes are character, world, or plot.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  const name = input.name.trim().slice(0, 80);
  const note = input.note.trim().slice(0, 400);
  if (!name || !note) {
    const error = new Error("Add a name and a short note.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  const id = newId();
  const createdAt = nowIso();
  await query(
    "INSERT INTO book_notes (id, user_id, book_item_id, kind, name, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [id, userId, input.bookItemId, input.kind, name, note, createdAt],
  );
  return { id, bookItemId: input.bookItemId, kind: input.kind, name, note, createdAt };
}

export async function deleteNote(userId: string, id: string): Promise<void> {
  await query("DELETE FROM book_notes WHERE id = ? AND user_id = ?", [id, userId]);
}
