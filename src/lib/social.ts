import { asInt, nowIso, query, queryOne } from "./db";

export async function followReader(followerId: string, username: string): Promise<void> {
  const target = await queryOne<{ id: string }>("SELECT id FROM users WHERE username = ? AND profile_public = 1", [username.trim().toLowerCase()]);
  if (!target) {
    const error = new Error("Reader not found.");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  if (target.id === followerId) {
    const error = new Error("You already have your own shelf.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  await query(
    "INSERT INTO reader_follows (follower_id, followee_id, created_at) VALUES (?, ?, ?) ON CONFLICT(follower_id, followee_id) DO NOTHING",
    [followerId, target.id, nowIso()],
  );
}

export async function unfollowReader(followerId: string, username: string): Promise<void> {
  const target = await queryOne<{ id: string }>("SELECT id FROM users WHERE username = ?", [username.trim().toLowerCase()]);
  if (!target) return;
  await query("DELETE FROM reader_follows WHERE follower_id = ? AND followee_id = ?", [followerId, target.id]);
}

export async function followingIds(userId: string): Promise<Set<string>> {
  const rows = await query<{ followee_id: string }>("SELECT followee_id FROM reader_follows WHERE follower_id = ?", [userId]);
  return new Set(rows.map((row) => row.followee_id));
}

export async function toggleRoomLike(userId: string, roomId: string): Promise<{ liked: boolean; likes: number }> {
  const room = await queryOne<{ id: string }>(
    `SELECT rooms.id FROM rooms JOIN users ON users.id = rooms.user_id WHERE rooms.id = ? AND users.profile_public = 1`,
    [roomId],
  );
  if (!room) {
    const error = new Error("Room not found.");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  const existing = await queryOne("SELECT room_id FROM room_likes WHERE user_id = ? AND room_id = ?", [userId, roomId]);
  if (existing) await query("DELETE FROM room_likes WHERE user_id = ? AND room_id = ?", [userId, roomId]);
  else await query("INSERT INTO room_likes (user_id, room_id, created_at) VALUES (?, ?, ?)", [userId, roomId, nowIso()]);
  const count = await queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM room_likes WHERE room_id = ?", [roomId]);
  return { liked: !existing, likes: asInt(count?.n) };
}

export async function toggleRoomBookmark(userId: string, roomId: string): Promise<{ bookmarked: boolean }> {
  const room = await queryOne<{ id: string }>(
    `SELECT rooms.id FROM rooms JOIN users ON users.id = rooms.user_id WHERE rooms.id = ? AND users.profile_public = 1`,
    [roomId],
  );
  if (!room) {
    const error = new Error("Room not found.");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  const existing = await queryOne("SELECT room_id FROM room_bookmarks WHERE user_id = ? AND room_id = ?", [userId, roomId]);
  if (existing) await query("DELETE FROM room_bookmarks WHERE user_id = ? AND room_id = ?", [userId, roomId]);
  else await query("INSERT INTO room_bookmarks (user_id, room_id, created_at) VALUES (?, ?, ?)", [userId, roomId, nowIso()]);
  return { bookmarked: !existing };
}

export async function roomSocial(roomId: string, viewerId?: string | null) {
  const likes = await queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM room_likes WHERE room_id = ?", [roomId]);
  const liked = viewerId ? Boolean(await queryOne("SELECT room_id FROM room_likes WHERE user_id = ? AND room_id = ?", [viewerId, roomId])) : false;
  const bookmarked = viewerId ? Boolean(await queryOne("SELECT room_id FROM room_bookmarks WHERE user_id = ? AND room_id = ?", [viewerId, roomId])) : false;
  return { likes: asInt(likes?.n), liked, bookmarked };
}
