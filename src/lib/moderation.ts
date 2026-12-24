import { newId, nowIso, query, queryOne } from "./db";

export const REPORT_REASONS = [
  { id: "spam", label: "Spam" },
  { id: "inappropriate", label: "Inappropriate content" },
  { id: "harassment", label: "Harassment" },
  { id: "other", label: "Other" },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["id"];
export type ReportTargetType = "room" | "profile" | "buddy_note" | "community_photo";

export async function blockedIds(userId: string): Promise<Set<string>> {
  const rows = await query<{ blocked_id: string }>("SELECT blocked_id FROM user_blocks WHERE blocker_id = ?", [userId]);
  return new Set(rows.map((row) => row.blocked_id));
}

export async function isBlocked(blockerId: string, blockedId: string): Promise<boolean> {
  const row = await queryOne("SELECT blocked_id FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?", [blockerId, blockedId]);
  return Boolean(row);
}

export async function blockUser(blockerId: string, username: string): Promise<{ blockedId: string }> {
  const target = await queryOne<{ id: string; username: string }>("SELECT id, username FROM users WHERE username = ?", [username.trim().toLowerCase()]);
  if (!target) {
    const error = new Error("Reader not found.");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  if (target.id === blockerId) {
    const error = new Error("You cannot block yourself.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  await query(
    "INSERT INTO user_blocks (blocker_id, blocked_id, created_at) VALUES (?, ?, ?) ON CONFLICT(blocker_id, blocked_id) DO NOTHING",
    [blockerId, target.id, nowIso()],
  );
  await query("DELETE FROM reader_follows WHERE (follower_id = ? AND followee_id = ?) OR (follower_id = ? AND followee_id = ?)", [
    blockerId,
    target.id,
    target.id,
    blockerId,
  ]);
  return { blockedId: target.id };
}

export async function unblockUser(blockerId: string, username: string): Promise<void> {
  const target = await queryOne<{ id: string }>("SELECT id FROM users WHERE username = ?", [username.trim().toLowerCase()]);
  if (!target) return;
  await query("DELETE FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?", [blockerId, target.id]);
}

export async function listBlocked(userId: string) {
  return query<{ username: string; display_name: string }>(
    `SELECT users.username, users.display_name
     FROM user_blocks
     JOIN users ON users.id = user_blocks.blocked_id
     WHERE user_blocks.blocker_id = ?
     ORDER BY users.display_name`,
    [userId],
  );
}

export async function reportUser(input: {
  reporterId: string;
  username?: string;
  userId?: string;
  targetType: ReportTargetType;
  targetId?: string;
  reason: string;
  details?: string;
}): Promise<void> {
  const reason = REPORT_REASONS.some((item) => item.id === input.reason) ? input.reason : "";
  if (!reason) {
    const error = new Error("Choose a report reason.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  const target = input.userId
    ? await queryOne<{ id: string }>("SELECT id FROM users WHERE id = ?", [input.userId])
    : await queryOne<{ id: string }>("SELECT id FROM users WHERE username = ?", [(input.username ?? "").trim().toLowerCase()]);
  if (!target) {
    const error = new Error("Reader not found.");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  if (target.id === input.reporterId) {
    const error = new Error("You cannot report yourself.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  await query(
    `INSERT INTO user_reports (id, reporter_id, target_user_id, target_type, target_id, reason, details, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newId(),
      input.reporterId,
      target.id,
      input.targetType,
      (input.targetId ?? "").slice(0, 80),
      reason,
      (input.details ?? "").trim().slice(0, 500),
      nowIso(),
    ],
  );
}
