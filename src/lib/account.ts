import { query, queryOne } from "./db";

export async function deleteAccount(userId: string): Promise<void> {
  const user = await queryOne<{ id: string; username: string }>("SELECT id, username FROM users WHERE id = ?", [userId]);
  if (!user) {
    const error = new Error("Account not found.");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  if (user.username === "demo") {
    const error = new Error("The guest demo shelf stays available. Create an account to manage deletion.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }

  const hosted = await query<{ id: string }>("SELECT id FROM buddy_reads WHERE host_id = ?", [userId]);
  for (const read of hosted) {
    await query("DELETE FROM buddy_read_reactions WHERE note_id IN (SELECT id FROM buddy_read_notes WHERE buddy_read_id = ?)", [read.id]);
    await query("DELETE FROM buddy_read_notes WHERE buddy_read_id = ?", [read.id]);
    await query("DELETE FROM buddy_read_members WHERE buddy_read_id = ?", [read.id]);
    await query("DELETE FROM buddy_read_invites WHERE buddy_read_id = ?", [read.id]);
  }
  await query("DELETE FROM buddy_reads WHERE host_id = ?", [userId]);
  await query("DELETE FROM buddy_read_reactions WHERE user_id = ?", [userId]);
  await query("DELETE FROM buddy_read_notes WHERE user_id = ?", [userId]);
  await query("DELETE FROM buddy_read_members WHERE user_id = ?", [userId]);
  await query("DELETE FROM buddy_read_invites WHERE inviter_id = ? OR invitee_id = ?", [userId, userId]);
  await query("DELETE FROM app_notifications WHERE user_id = ?", [userId]);

  const rooms = await query<{ id: string }>("SELECT id FROM rooms WHERE user_id = ?", [userId]);
  for (const room of rooms) {
    await query("DELETE FROM room_likes WHERE room_id = ?", [room.id]);
    await query("DELETE FROM room_bookmarks WHERE room_id = ?", [room.id]);
    await query("DELETE FROM shelves WHERE room_id = ?", [room.id]);
  }

  await query("DELETE FROM placements WHERE user_id = ?", [userId]);
  await query("DELETE FROM rooms WHERE user_id = ?", [userId]);
  await query("DELETE FROM quotes WHERE user_id = ?", [userId]);
  await query("DELETE FROM reading_sessions WHERE user_id = ?", [userId]);
  await query("DELETE FROM library_items WHERE user_id = ?", [userId]);
  await query("DELETE FROM follows WHERE user_id = ?", [userId]);
  await query("DELETE FROM watches WHERE user_id = ?", [userId]);
  await query("DELETE FROM release_overrides WHERE user_id = ?", [userId]);
  await query("DELETE FROM unlocks WHERE user_id = ?", [userId]);
  await query("DELETE FROM reader_follows WHERE follower_id = ? OR followee_id = ?", [userId, userId]);
  await query("DELETE FROM room_likes WHERE user_id = ?", [userId]);
  await query("DELETE FROM room_bookmarks WHERE user_id = ?", [userId]);
  await query("DELETE FROM reading_playlists WHERE user_id = ?", [userId]);
  await query("DELETE FROM bingo_progress WHERE user_id = ?", [userId]);
  await query("DELETE FROM book_notes WHERE user_id = ?", [userId]);
  await query("DELETE FROM user_reports WHERE reporter_id = ? OR target_user_id = ?", [userId, userId]);
  await query("DELETE FROM user_blocks WHERE blocker_id = ? OR blocked_id = ?", [userId, userId]);
  await query("DELETE FROM community_book_photos WHERE uploader_user_id = ?", [userId]);
  await query("DELETE FROM billing_events WHERE user_id = ?", [userId]);
  await query("DELETE FROM billing_customers WHERE user_id = ?", [userId]);
  await query("DELETE FROM sessions WHERE user_id = ?", [userId]);
  await query("DELETE FROM users WHERE id = ?", [userId]);
}
