import { newId, nowIso, query } from "./db";

export async function notifyUser(userId: string, input: { kind: string; title: string; body: string; href?: string }): Promise<void> {
  await query(
    "INSERT INTO app_notifications (id, user_id, kind, title, body, href, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [newId(), userId, input.kind, input.title.slice(0, 80), input.body.slice(0, 240), (input.href ?? "").slice(0, 180), nowIso()],
  );
}

export async function listNotifications(userId: string) {
  const rows = await query<{
    id: string;
    kind: string;
    title: string;
    body: string;
    href: string;
    read_at: string | null;
    created_at: string;
  }>(
    "SELECT id, kind, title, body, href, read_at, created_at FROM app_notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 40",
    [userId],
  );
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    title: row.title,
    body: row.body,
    href: row.href,
    read: Boolean(row.read_at),
    createdAt: row.created_at,
  }));
}

export async function markNotificationsRead(userId: string, id?: string): Promise<void> {
  const stamp = nowIso();
  if (id) {
    await query("UPDATE app_notifications SET read_at = ? WHERE user_id = ? AND id = ? AND read_at IS NULL", [stamp, userId, id]);
    return;
  }
  await query("UPDATE app_notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL", [stamp, userId]);
}
