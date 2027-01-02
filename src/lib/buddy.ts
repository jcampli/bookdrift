import { asInt, newId, nowIso, query, queryOne } from "./db";
import { blockedIds } from "./moderation";
import { notifyUser } from "./notifications";

const MEMBER_CAP = 10;
const REACTIONS = new Set(["☕", "✨", "📖"]);

type ProgressRow = {
  progress: number | null;
  current_page: number | null;
  current_chapter: number | null;
  status: string | null;
};

function fail(message: string, status: number): never {
  const error = new Error(message);
  (error as Error & { status: number }).status = status;
  throw error;
}

function noteHint(note: { chapter: number | null; page: number | null; progress_percent: number }): string {
  if (note.chapter != null) return `A note is waiting at chapter ${asInt(note.chapter)}`;
  if (note.page != null) return `A note is waiting at page ${asInt(note.page)}`;
  return `A note is waiting at ${asInt(note.progress_percent)}%`;
}

export function noteUnlocked(
  note: { user_id: string; chapter: number | null; page: number | null; progress_percent: number },
  viewerId: string,
  progress: { progressPercent: number; currentPage: number | null; currentChapter: number | null },
): boolean {
  if (note.user_id === viewerId) return true;
  if (note.chapter != null) return progress.currentChapter != null && progress.currentChapter >= asInt(note.chapter);
  if (note.page != null) return progress.currentPage != null && progress.currentPage >= asInt(note.page);
  return progress.progressPercent >= asInt(note.progress_percent);
}

async function memberProgress(userId: string, workId: string) {
  const row = await queryOne<ProgressRow>(
    "SELECT progress, current_page, current_chapter, status FROM library_items WHERE user_id = ? AND work_id = ?",
    [userId, workId],
  );
  return {
    progressPercent: asInt(row?.progress),
    currentPage: row?.current_page == null ? null : asInt(row.current_page),
    currentChapter: row?.current_chapter == null ? null : asInt(row.current_chapter),
    finished: row?.status === "finished" || asInt(row?.progress) >= 100,
  };
}

async function requireMember(readId: string, userId: string) {
  const member = await queryOne("SELECT user_id FROM buddy_read_members WHERE buddy_read_id = ? AND user_id = ?", [readId, userId]);
  if (!member) fail("Join the buddy read first.", 403);
}

async function memberCount(readId: string): Promise<number> {
  const row = await queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM buddy_read_members WHERE buddy_read_id = ?", [readId]);
  return asInt(row?.n);
}

export async function listBuddyReads(userId: string) {
  const reads = await query<{ id: string }>(
    `SELECT buddy_reads.id
     FROM buddy_reads
     JOIN buddy_read_members ON buddy_read_members.buddy_read_id = buddy_reads.id
     WHERE buddy_read_members.user_id = ?
     ORDER BY buddy_reads.created_at DESC`,
    [userId],
  );
  const result = [];
  for (const read of reads) result.push(await buddyReadDetail(read.id, userId));
  return result;
}

export async function listBuddyInvites(userId: string) {
  return query<{
    id: string;
    readId: string;
    title: string;
    bookTitle: string;
    inviterName: string;
    createdAt: string;
  }>(
    `SELECT buddy_read_invites.id AS id, buddy_reads.id AS readId, buddy_reads.title AS title, works.title AS bookTitle,
            users.display_name AS inviterName, buddy_read_invites.created_at AS createdAt
     FROM buddy_read_invites
     JOIN buddy_reads ON buddy_reads.id = buddy_read_invites.buddy_read_id
     JOIN works ON works.id = buddy_reads.work_id
     JOIN users ON users.id = buddy_read_invites.inviter_id
     WHERE buddy_read_invites.invitee_id = ? AND buddy_read_invites.status = 'pending'
     ORDER BY buddy_read_invites.created_at DESC`,
    [userId],
  );
}

export async function listInviteFriends(userId: string) {
  const rows = await query<{ username: string; display_name: string }>(
    `SELECT users.username, users.display_name
     FROM reader_follows
     JOIN users ON users.id = reader_follows.followee_id
     WHERE reader_follows.follower_id = ?
     ORDER BY users.display_name`,
    [userId],
  );
  return rows.map((row) => ({ username: row.username, displayName: row.display_name }));
}

export async function buddyReadDetail(readId: string, viewerId: string) {
  const read = await queryOne<{ id: string; work_id: string; host_id: string; title: string }>(
    "SELECT id, work_id, host_id, title FROM buddy_reads WHERE id = ?",
    [readId],
  );
  if (!read) fail("Buddy read not found.", 404);
  const membership = await queryOne("SELECT user_id FROM buddy_read_members WHERE buddy_read_id = ? AND user_id = ?", [readId, viewerId]);
  if (!membership) fail("Join the buddy read first.", 403);

  const work = await queryOne<{ title: string }>("SELECT title FROM works WHERE id = ?", [read.work_id]);
  const members = await query<{
    user_id: string;
    username: string;
    display_name: string;
    progress: number | null;
    current_page: number | null;
    current_chapter: number | null;
    status: string | null;
  }>(
    `SELECT users.id AS user_id, users.username, users.display_name, library_items.progress, library_items.current_page,
            library_items.current_chapter, library_items.status
     FROM buddy_read_members
     JOIN users ON users.id = buddy_read_members.user_id
     LEFT JOIN library_items ON library_items.user_id = users.id AND library_items.work_id = ?
     WHERE buddy_read_members.buddy_read_id = ?
     ORDER BY users.display_name`,
    [read.work_id, readId],
  );
  const blocked = await blockedIds(viewerId);
  const visibleMembers = members.filter((member) => !blocked.has(member.user_id));
  const mine = await memberProgress(viewerId, read.work_id);
  const notes = await query<{
    id: string;
    user_id: string;
    username: string;
    display_name: string;
    body: string;
    progress_percent: number;
    page: number | null;
    chapter: number | null;
    parent_id: string | null;
    created_at: string;
  }>(
    `SELECT buddy_read_notes.id, buddy_read_notes.user_id, users.username, users.display_name, buddy_read_notes.body,
            buddy_read_notes.progress_percent, buddy_read_notes.page, buddy_read_notes.chapter, buddy_read_notes.parent_id, buddy_read_notes.created_at
     FROM buddy_read_notes JOIN users ON users.id = buddy_read_notes.user_id
     WHERE buddy_read_notes.buddy_read_id = ?
     ORDER BY buddy_read_notes.created_at`,
    [readId],
  );
  const reactions = await query<{ note_id: string; user_id: string; emoji: string }>(
    `SELECT buddy_read_reactions.note_id, buddy_read_reactions.user_id, buddy_read_reactions.emoji
     FROM buddy_read_reactions
     JOIN buddy_read_notes ON buddy_read_notes.id = buddy_read_reactions.note_id
     WHERE buddy_read_notes.buddy_read_id = ?`,
    [readId],
  );
  const unlockedIds = new Set<string>();
  const visibleNotes = notes.filter((note) => !blocked.has(note.user_id)).map((note) => {
    const parentLocked = note.parent_id ? !unlockedIds.has(note.parent_id) && notes.some((parent) => parent.id === note.parent_id && !noteUnlocked(parent, viewerId, mine)) : false;
    const unlocked = !parentLocked && noteUnlocked(note, viewerId, mine);
    if (unlocked) unlockedIds.add(note.id);
    const noteReactions = unlocked
      ? reactions.filter((reaction) => reaction.note_id === note.id).map((reaction) => ({ userId: reaction.user_id, emoji: reaction.emoji }))
      : [];
    return {
      id: note.id,
      userId: note.user_id,
      username: note.username,
      displayName: note.display_name,
      body: unlocked ? note.body : null,
      locked: !unlocked,
      hint: unlocked ? null : noteHint(note),
      progressPercent: asInt(note.progress_percent),
      page: note.page == null ? null : asInt(note.page),
      chapter: note.chapter == null ? null : asInt(note.chapter),
      parentId: note.parent_id,
      reactions: noteReactions,
      createdAt: note.created_at,
    };
  });

  return {
    id: read.id,
    workId: read.work_id,
    title: read.title,
    bookTitle: work?.title ?? read.title,
    hostId: read.host_id,
    joined: true,
    myProgress: mine.progressPercent,
    myPage: mine.currentPage,
    myChapter: mine.currentChapter,
    members: visibleMembers.map((member) => ({
      userId: member.user_id,
      username: member.username,
      displayName: member.display_name,
      progressPercent: asInt(member.progress),
      currentPage: member.current_page == null ? null : asInt(member.current_page),
      currentChapter: member.current_chapter == null ? null : asInt(member.current_chapter),
      finished: member.status === "finished" || asInt(member.progress) >= 100,
    })),
    notes: visibleNotes,
  };
}

export async function startBuddyRead(userId: string, workId: string, name?: string): Promise<string> {
  const work = await queryOne<{ id: string; title: string }>("SELECT id, title FROM works WHERE id = ?", [workId]);
  if (!work) fail("Book not found.", 404);
  const existing = await queryOne<{ id: string }>(
    `SELECT buddy_reads.id FROM buddy_reads
     JOIN buddy_read_members ON buddy_read_members.buddy_read_id = buddy_reads.id
     WHERE buddy_reads.work_id = ? AND buddy_read_members.user_id = ? AND buddy_reads.host_id = ?`,
    [workId, userId, userId],
  );
  if (existing) {
    const title = (name ?? "").trim().slice(0, 60);
    if (title) await query("UPDATE buddy_reads SET title = ? WHERE id = ? AND host_id = ?", [title, existing.id, userId]);
    return existing.id;
  }
  const id = newId();
  const stamp = nowIso();
  const title = (name ?? "").trim().slice(0, 60) || work.title;
  await query("INSERT INTO buddy_reads (id, work_id, host_id, title, created_at) VALUES (?, ?, ?, ?, ?)", [id, workId, userId, title, stamp]);
  await query("INSERT INTO buddy_read_members (buddy_read_id, user_id, joined_at) VALUES (?, ?, ?)", [id, userId, stamp]);
  return id;
}

export async function inviteToBuddyRead(hostId: string, readId: string, username: string): Promise<void> {
  const read = await queryOne<{ id: string; host_id: string; title: string; work_id: string }>(
    "SELECT id, host_id, title, work_id FROM buddy_reads WHERE id = ?",
    [readId],
  );
  if (!read) fail("Buddy read not found.", 404);
  await requireMember(readId, hostId);
  if ((await memberCount(readId)) >= MEMBER_CAP) fail("A buddy read can have up to 10 readers.", 400);
  const invitee = await queryOne<{ id: string; display_name: string }>(
    "SELECT id, display_name FROM users WHERE username = ?",
    [username.trim().toLowerCase()],
  );
  if (!invitee) fail("Reader not found.", 404);
  if (invitee.id === hostId) fail("You are already in this buddy read.", 400);
  const linked = await queryOne(
    `SELECT follower_id FROM reader_follows
     WHERE (follower_id = ? AND followee_id = ?) OR (follower_id = ? AND followee_id = ?)`,
    [hostId, invitee.id, invitee.id, hostId],
  );
  if (!linked) fail("Invite someone you follow, or someone who follows you.", 403);
  const already = await queryOne("SELECT user_id FROM buddy_read_members WHERE buddy_read_id = ? AND user_id = ?", [readId, invitee.id]);
  if (already) fail("That reader is already in this buddy read.", 400);
  const pending = await queryOne<{ id: string; status: string }>(
    "SELECT id, status FROM buddy_read_invites WHERE buddy_read_id = ? AND invitee_id = ?",
    [readId, invitee.id],
  );
  if (pending?.status === "pending") return;
  const stamp = nowIso();
  if (pending) {
    await query("UPDATE buddy_read_invites SET status = 'pending', inviter_id = ?, created_at = ? WHERE id = ?", [hostId, stamp, pending.id]);
  } else {
    await query(
      "INSERT INTO buddy_read_invites (id, buddy_read_id, inviter_id, invitee_id, status, created_at) VALUES (?, ?, ?, ?, 'pending', ?)",
      [newId(), readId, hostId, invitee.id, stamp],
    );
  }
  const host = await queryOne<{ display_name: string }>("SELECT display_name FROM users WHERE id = ?", [hostId]);
  const work = await queryOne<{ title: string }>("SELECT title FROM works WHERE id = ?", [read.work_id]);
  await notifyUser(invitee.id, {
    kind: "buddy_invite",
    title: "Buddy read invite",
    body: `${host?.display_name ?? "A reader"} invited you to ${read.title || work?.title || "a buddy read"}.`,
    href: `/discover?buddy=${readId}`,
  });
}

export async function respondToBuddyInvite(userId: string, inviteId: string, accept: boolean): Promise<string | null> {
  const invite = await queryOne<{ id: string; buddy_read_id: string; invitee_id: string; status: string }>(
    "SELECT id, buddy_read_id, invitee_id, status FROM buddy_read_invites WHERE id = ?",
    [inviteId],
  );
  if (!invite || invite.invitee_id !== userId) fail("Invite not found.", 404);
  if (invite.status !== "pending") fail("That invite is no longer open.", 400);
  if (!accept) {
    await query("UPDATE buddy_read_invites SET status = 'declined' WHERE id = ?", [invite.id]);
    return null;
  }
  if ((await memberCount(invite.buddy_read_id)) >= MEMBER_CAP) fail("A buddy read can have up to 10 readers.", 400);
  await query(
    "INSERT INTO buddy_read_members (buddy_read_id, user_id, joined_at) VALUES (?, ?, ?) ON CONFLICT(buddy_read_id, user_id) DO NOTHING",
    [invite.buddy_read_id, userId, nowIso()],
  );
  await query("UPDATE buddy_read_invites SET status = 'accepted' WHERE id = ?", [invite.id]);
  return invite.buddy_read_id;
}

export async function joinBuddyRead(userId: string, readId: string): Promise<void> {
  const invite = await queryOne<{ id: string }>(
    "SELECT id FROM buddy_read_invites WHERE buddy_read_id = ? AND invitee_id = ? AND status = 'pending'",
    [readId, userId],
  );
  if (!invite) fail("Ask the host for an invite.", 403);
  await respondToBuddyInvite(userId, invite.id, true);
}

export async function addBuddyNote(
  userId: string,
  readId: string,
  body: string,
  input: { progressPercent?: number; page?: number | null; chapter?: number | null; parentId?: string | null },
): Promise<void> {
  await requireMember(readId, userId);
  const read = await queryOne<{ work_id: string }>("SELECT work_id FROM buddy_reads WHERE id = ?", [readId]);
  if (!read) fail("Buddy read not found.", 404);
  const text = body.trim().slice(0, 500);
  if (!text) fail("Write a note first.", 400);
  const progress = await memberProgress(userId, read.work_id);
  const chapter = input.chapter == null || input.chapter === undefined ? null : Math.max(1, Math.round(input.chapter));
  const page = input.page == null ? progress.currentPage : Math.max(0, Math.round(input.page));
  if (chapter == null && page == null && input.progressPercent == null) fail("Pin the note to a chapter or a page.", 400);
  if (input.parentId) {
    const parent = await queryOne<{ id: string; parent_id: string | null }>(
      "SELECT id, parent_id FROM buddy_read_notes WHERE id = ? AND buddy_read_id = ?",
      [input.parentId, readId],
    );
    if (!parent || parent.parent_id) fail("Reply to a note in this buddy read.", 400);
  }
  await query(
    `INSERT INTO buddy_read_notes (id, buddy_read_id, user_id, body, progress_percent, page, chapter, parent_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newId(),
      readId,
      userId,
      text,
      Math.max(0, Math.min(100, Math.round(input.progressPercent ?? progress.progressPercent))),
      page,
      chapter,
      input.parentId ?? null,
      nowIso(),
    ],
  );
}

export async function reactToBuddyNote(userId: string, noteId: string, emoji: string): Promise<void> {
  if (!REACTIONS.has(emoji)) fail("Choose a reaction.", 400);
  const note = await queryOne<{ id: string; buddy_read_id: string; user_id: string; chapter: number | null; page: number | null; progress_percent: number; parent_id: string | null }>(
    "SELECT id, buddy_read_id, user_id, chapter, page, progress_percent, parent_id FROM buddy_read_notes WHERE id = ?",
    [noteId],
  );
  if (!note) fail("Note not found.", 404);
  await requireMember(note.buddy_read_id, userId);
  const read = await queryOne<{ work_id: string }>("SELECT work_id FROM buddy_reads WHERE id = ?", [note.buddy_read_id]);
  if (!read) fail("Buddy read not found.", 404);
  const progress = await memberProgress(userId, read.work_id);
  if (!noteUnlocked(note, userId, progress)) fail("That note is still sealed.", 403);
  const existing = await queryOne("SELECT note_id FROM buddy_read_reactions WHERE note_id = ? AND user_id = ?", [noteId, userId]);
  if (existing) {
    await query("DELETE FROM buddy_read_reactions WHERE note_id = ? AND user_id = ?", [noteId, userId]);
    return;
  }
  await query(
    "INSERT INTO buddy_read_reactions (note_id, user_id, emoji, created_at) VALUES (?, ?, ?, ?)",
    [noteId, userId, emoji, nowIso()],
  );
}

export async function notifyBuddyFinish(userId: string, workId: string, bookTitle: string): Promise<void> {
  const reads = await query<{ id: string; title: string }>(
    `SELECT buddy_reads.id, buddy_reads.title
     FROM buddy_reads
     JOIN buddy_read_members ON buddy_read_members.buddy_read_id = buddy_reads.id
     WHERE buddy_read_members.user_id = ? AND buddy_reads.work_id = ?`,
    [userId, workId],
  );
  if (!reads.length) return;
  const reader = await queryOne<{ display_name: string }>("SELECT display_name FROM users WHERE id = ?", [userId]);
  for (const read of reads) {
    const members = await query<{ user_id: string }>(
      "SELECT user_id FROM buddy_read_members WHERE buddy_read_id = ? AND user_id <> ?",
      [read.id, userId],
    );
    for (const member of members) {
      await notifyUser(member.user_id, {
        kind: "buddy_finish",
        title: "A buddy finished",
        body: `${reader?.display_name ?? "A reader"} finished ${bookTitle} in ${read.title}.`,
        href: `/discover?buddy=${read.id}`,
      });
    }
  }
}

export async function openBuddyReads(viewerId?: string) {
  if (!viewerId) return [];
  const reads = await query<{ id: string; title: string; work_id: string }>(
    `SELECT buddy_reads.id, buddy_reads.title, buddy_reads.work_id
     FROM buddy_reads
     JOIN buddy_read_members ON buddy_read_members.buddy_read_id = buddy_reads.id
     WHERE buddy_read_members.user_id = ?
     ORDER BY buddy_reads.created_at DESC
     LIMIT 12`,
    [viewerId],
  );
  return reads;
}
