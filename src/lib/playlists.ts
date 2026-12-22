import { asString, newId, nowIso, query, queryOne } from "./db";
import { parsePlaylistUrl, type PlaylistProvider } from "./playlist-url";

export type ReadingPlaylist = {
  id: string;
  bookItemId: string | null;
  title: string;
  provider: PlaylistProvider;
  url: string;
  embedUrl: string;
  createdAt: string;
};

type PlaylistRow = {
  id: string;
  book_item_id: string | null;
  title: string;
  provider: string;
  url: string;
  embed_url: string;
  created_at: string;
};

function mapPlaylist(row: PlaylistRow): ReadingPlaylist {
  return {
    id: row.id,
    bookItemId: row.book_item_id,
    title: row.title,
    provider: row.provider === "apple_music" ? "apple_music" : "spotify",
    url: row.url,
    embedUrl: row.embed_url,
    createdAt: row.created_at,
  };
}

export async function listPlaylists(userId: string, bookItemId?: string | null): Promise<ReadingPlaylist[]> {
  if (bookItemId) {
    const rows = await query<PlaylistRow>(
      `SELECT id, book_item_id, title, provider, url, embed_url, created_at
       FROM reading_playlists
       WHERE user_id = ? AND (book_item_id = ? OR book_item_id IS NULL)
       ORDER BY CASE WHEN book_item_id = ? THEN 0 ELSE 1 END, created_at DESC`,
      [userId, bookItemId, bookItemId],
    );
    return rows.map(mapPlaylist);
  }
  const rows = await query<PlaylistRow>(
    `SELECT id, book_item_id, title, provider, url, embed_url, created_at
     FROM reading_playlists WHERE user_id = ? ORDER BY created_at DESC`,
    [userId],
  );
  return rows.map(mapPlaylist);
}

export async function addPlaylist(
  userId: string,
  input: { url: string; title?: string; bookItemId?: string | null },
): Promise<ReadingPlaylist> {
  const parsed = parsePlaylistUrl(input.url);
  const title = (input.title ?? "").trim().slice(0, 80) || defaultTitle(parsed.provider, parsed.kind);
  let bookItemId = input.bookItemId?.trim() || null;
  if (bookItemId) {
    const book = await queryOne<{ id: string }>("SELECT id FROM library_items WHERE id = ? AND user_id = ?", [bookItemId, userId]);
    if (!book) {
      const error = new Error("Book not found");
      (error as Error & { status: number }).status = 404;
      throw error;
    }
  }
  const count = await queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM reading_playlists WHERE user_id = ?", [userId]);
  if (Number(count?.n ?? 0) >= 40) {
    const error = new Error("Playlist shelf is full. Remove one to add another.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  const id = newId();
  await query(
    `INSERT INTO reading_playlists (id, user_id, book_item_id, title, provider, url, embed_url, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, userId, bookItemId, title, parsed.provider, parsed.url, parsed.embedUrl, nowIso()],
  );
  const row = await queryOne<PlaylistRow>(
    "SELECT id, book_item_id, title, provider, url, embed_url, created_at FROM reading_playlists WHERE id = ?",
    [id],
  );
  if (!row) throw new Error("Could not save playlist");
  return mapPlaylist(row);
}

export async function deletePlaylist(userId: string, id: string): Promise<void> {
  await query("DELETE FROM reading_playlists WHERE id = ? AND user_id = ?", [id, userId]);
}

function defaultTitle(provider: PlaylistProvider, kind: string): string {
  const source = provider === "spotify" ? "Spotify" : "Apple Music";
  if (kind === "album") return `${source} album`;
  if (kind === "track" || kind === "song") return `${source} track`;
  if (kind === "station") return `${source} station`;
  return `${source} playlist`;
}

export function asPlaylistProvider(value: unknown): PlaylistProvider | null {
  const text = asString(value);
  if (text === "spotify" || text === "apple_music") return text;
  return null;
}
