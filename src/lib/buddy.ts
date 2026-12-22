import { asInt, newId, nowIso, query, queryOne } from "./db";
import { blockedIds } from "./moderation";

export async function listBuddyReads(userId: string) {
  const reads = await query<{ id: string; work_id: string; host_id: string; title: string; created_at: string }>(
    `SELECT buddy_reads.id, buddy_reads.work_id, buddy_reads.host_id, buddy_reads.title, buddy_reads.created_at
     FROM buddy_reads
     JOIN buddy_read_members ON buddy_read_members.buddy_read_id = buddy_reads.id
     WHERE buddy_read_members.user_id = ?
     ORDER BY buddy_reads.created_at DESC`,
    [userId],
  );
  const result = [];
  for (const read of reads) {
    result.push(await buddyReadDetail(read.id, userId));
  }
  return result;
}

export async function buddyReadDetail(readId: string, viewerId: string) {
  const read = await queryOne<{ id: string; work_id: string; host_id: string; title: string }>(
    "SELECT id, work_id, host_id, title FROM buddy_reads WHERE id = ?",
    [readId],
  );
  if (!read) {
    const error = new Error("Buddy read not found.");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  const members = await query<{ user_id: string; username: string; display_name: string; progress: number | null; current_page: number | null }>(
    `SELECT users.id AS user_id, users.username, users.display_name, library_items.progress, library_items.current_page
     FROM buddy_read_members
     JOIN users ON users.id = buddy_read_members.user_id
     LEFT JOIN library_items ON library_items.user_id = users.id AND library_items.work_id = ?
     WHERE buddy_read_members.buddy_read_id = ?
     ORDER BY users.display_name`,
    [read.work_id, readId],
  );
  const blocked = await blockedIds(viewerId);
  const visibleMembers = members.filter((member) => !blocked.has(member.user_id));
  const mine = members.find((member) => member.user_id === viewerId);
  const myProgress = asInt(mine?.progress);
  const notes = await query<{ id: string; user_id: string; username: string; display_name: string; body: string; progress_percent: number; page: number | null; created_at: string }>(
    `SELECT buddy_read_notes.id, buddy_read_notes.user_id, users.username, users.display_name, buddy_read_notes.body, buddy_read_notes.progress_percent, buddy_read_notes.page, buddy_read_notes.created_at
     FROM buddy_read_notes JOIN users ON users.id = buddy_read_notes.user_id
     WHERE buddy_read_notes.buddy_read_id = ?
     ORDER BY buddy_read_notes.created_at`,
    [readId],
  );
  return {
    id: read.id,
    workId: read.work_id,
    title: read.title,
    hostId: read.host_id,
    joined: Boolean(mine),
    myProgress,
    members: visibleMembers.map((member) => ({
      userId: member.user_id,
      username: member.username,
      displayName: member.display_name,
      progressPercent: asInt(member.progress),
      currentPage: member.current_page == null ? null : asInt(member.current_page),
    })),
    notes: notes.filter((note) => !blocked.has(note.user_id)).map((note) => ({
      id: note.id,
      userId: note.user_id,
      username: note.username,
      displayName: note.display_name,
      body: note.body,
      progressPercent: asInt(note.progress_percent),
      page: note.page == null ? null : asInt(note.page),
      spoiler: asInt(note.progress_percent) > myProgress && note.user_id !== viewerId,
      createdAt: note.created_at,
    })),
  };
}

export async function startBuddyRead(userId: string, workId: string): Promise<string> {
  const work = await queryOne<{ id: string; title: string }>("SELECT id, title FROM works WHERE id = ?", [workId]);
  if (!work) {
    const error = new Error("Book not found.");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  const existing = await queryOne<{ id: string }>(
    `SELECT buddy_reads.id FROM buddy_reads
     JOIN buddy_read_members ON buddy_read_members.buddy_read_id = buddy_reads.id
     WHERE buddy_reads.work_id = ? AND buddy_read_members.user_id = ?`,
    [workId, userId],
  );
  if (existing) return existing.id;
  const id = newId();
  const stamp = nowIso();
  await query("INSERT INTO buddy_reads (id, work_id, host_id, title, created_at) VALUES (?, ?, ?, ?, ?)", [id, workId, userId, work.title, stamp]);
  await query("INSERT INTO buddy_read_members (buddy_read_id, user_id, joined_at) VALUES (?, ?, ?)", [id, userId, stamp]);
  return id;
}

export async function joinBuddyRead(userId: string, readId: string): Promise<void> {
  const read = await queryOne<{ id: string }>("SELECT id FROM buddy_reads WHERE id = ?", [readId]);
  if (!read) {
    const error = new Error("Buddy read not found.");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  await query(
    "INSERT INTO buddy_read_members (buddy_read_id, user_id, joined_at) VALUES (?, ?, ?) ON CONFLICT(buddy_read_id, user_id) DO NOTHING",
    [readId, userId, nowIso()],
  );
}

export async function addBuddyNote(userId: string, readId: string, body: string, progressPercent: number, page: number | null): Promise<void> {
  const member = await queryOne("SELECT user_id FROM buddy_read_members WHERE buddy_read_id = ? AND user_id = ?", [readId, userId]);
  if (!member) {
    const error = new Error("Join the buddy read first.");
    (error as Error & { status: number }).status = 403;
    throw error;
  }
  const text = body.trim().slice(0, 500);
  if (!text) {
    const error = new Error("Write a check-in first.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  await query(
    "INSERT INTO buddy_read_notes (id, buddy_read_id, user_id, body, progress_percent, page, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [newId(), readId, userId, text, Math.max(0, Math.min(100, Math.round(progressPercent))), page, nowIso()],
  );
}

export async function openBuddyReads(viewerId?: string) {
  const reads = await query<{ id: string; title: string; work_id: string; host_id: string }>(
    "SELECT id, title, work_id, host_id FROM buddy_reads ORDER BY created_at DESC LIMIT 24",
  );
  if (!viewerId) return reads.slice(0, 12).map(({ host_id: _host, ...read }) => read);
  const blocked = await blockedIds(viewerId);
  return reads.filter((read) => !blocked.has(read.host_id)).slice(0, 12).map(({ host_id: _host, ...read }) => read);
}
