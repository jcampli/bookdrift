import { requireUser } from "@/lib/auth";
import {
  addBuddyNote,
  buddyReadDetail,
  inviteToBuddyRead,
  joinBuddyRead,
  listBuddyInvites,
  listBuddyReads,
  listInviteFriends,
  reactToBuddyNote,
  respondToBuddyInvite,
  startBuddyRead,
} from "@/lib/buddy";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";

export async function GET(request: Request) {
  try {
    await ensureReady();
    const user = await requireUser();
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (id) return json({ read: await buddyReadDetail(id, user.id) });
    if (url.searchParams.get("friends") === "1") return json({ friends: await listInviteFriends(user.id) });
    return json({ reads: await listBuddyReads(user.id), invites: await listBuddyInvites(user.id) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const body = await readJson<{
      action?: string;
      workId?: string;
      readId?: string;
      name?: string;
      username?: string;
      inviteId?: string;
      body?: string;
      progressPercent?: number;
      page?: number | null;
      chapter?: number | null;
      parentId?: string | null;
      noteId?: string;
      emoji?: string;
    }>(request);
    if (body.action === "start" && body.workId) {
      const id = await startBuddyRead(user.id, body.workId, body.name);
      return json({ read: await buddyReadDetail(id, user.id) });
    }
    if (body.action === "invite" && body.readId && body.username) {
      await inviteToBuddyRead(user.id, body.readId, body.username);
      return json({ ok: true, invites: await listBuddyInvites(user.id) });
    }
    if (body.action === "accept" && body.inviteId) {
      const readId = await respondToBuddyInvite(user.id, body.inviteId, true);
      return json({ read: readId ? await buddyReadDetail(readId, user.id) : null });
    }
    if (body.action === "decline" && body.inviteId) {
      await respondToBuddyInvite(user.id, body.inviteId, false);
      return json({ ok: true });
    }
    if (body.action === "join" && body.readId) {
      await joinBuddyRead(user.id, body.readId);
      return json({ read: await buddyReadDetail(body.readId, user.id) });
    }
    if (body.action === "note" && body.readId) {
      await addBuddyNote(user.id, body.readId, body.body ?? "", {
        progressPercent: body.progressPercent,
        page: body.page,
        chapter: body.chapter,
        parentId: body.parentId,
      });
      return json({ read: await buddyReadDetail(body.readId, user.id) });
    }
    if (body.action === "react" && body.noteId && body.emoji) {
      await reactToBuddyNote(user.id, body.noteId, body.emoji);
      const note = body.readId;
      if (!note) return json({ ok: true });
      return json({ read: await buddyReadDetail(note, user.id) });
    }
    return json({ error: "Unknown buddy read action." }, 400);
  } catch (error) {
    return errorResponse(error);
  }
}
