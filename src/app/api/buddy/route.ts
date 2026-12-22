import { requireUser } from "@/lib/auth";
import { addBuddyNote, buddyReadDetail, joinBuddyRead, listBuddyReads, openBuddyReads, startBuddyRead } from "@/lib/buddy";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";

export async function GET(request: Request) {
  try {
    await ensureReady();
    const user = await requireUser();
    const id = new URL(request.url).searchParams.get("id");
    if (id) return json({ read: await buddyReadDetail(id, user.id) });
    return json({ reads: await listBuddyReads(user.id), open: await openBuddyReads(user.id) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const body = await readJson<{ action?: string; workId?: string; readId?: string; body?: string; progressPercent?: number; page?: number | null }>(request);
    if (body.action === "start" && body.workId) {
      const id = await startBuddyRead(user.id, body.workId);
      return json({ read: await buddyReadDetail(id, user.id) });
    }
    if (body.action === "join" && body.readId) {
      await joinBuddyRead(user.id, body.readId);
      return json({ read: await buddyReadDetail(body.readId, user.id) });
    }
    if (body.action === "note" && body.readId) {
      await addBuddyNote(user.id, body.readId, body.body ?? "", body.progressPercent ?? 0, body.page ?? null);
      return json({ read: await buddyReadDetail(body.readId, user.id) });
    }
    return json({ error: "Unknown buddy read action." }, 400);
  } catch (error) {
    return errorResponse(error);
  }
}
