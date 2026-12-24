import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";
import { blockUser, listBlocked, reportUser, unblockUser, type ReportTargetType } from "@/lib/moderation";

export async function GET() {
  try {
    await ensureReady();
    const user = await requireUser();
    const blocked = await listBlocked(user.id);
    return json({
      blocked: blocked.map((row) => ({ username: row.username, displayName: row.display_name })),
    });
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
      username?: string;
      userId?: string;
      targetType?: ReportTargetType;
      targetId?: string;
      reason?: string;
      details?: string;
    }>(request);
    if (body.action === "block" && body.username) {
      await blockUser(user.id, body.username);
      return json({ ok: true, blocked: true });
    }
    if (body.action === "unblock" && body.username) {
      await unblockUser(user.id, body.username);
      return json({ ok: true, blocked: false });
    }
    if (body.action === "report") {
      const targetType = body.targetType === "room" || body.targetType === "buddy_note" || body.targetType === "profile" || body.targetType === "community_photo" ? body.targetType : "profile";
      await reportUser({
        reporterId: user.id,
        username: body.username,
        userId: body.userId,
        targetType,
        targetId: body.targetId,
        reason: body.reason ?? "",
        details: body.details,
      });
      return json({ ok: true, reported: true });
    }
    return json({ error: "Unknown moderation action." }, 400);
  } catch (error) {
    return errorResponse(error);
  }
}
