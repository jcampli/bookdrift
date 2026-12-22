import { getSessionUser, requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";
import { followReader, toggleRoomBookmark, toggleRoomLike, unfollowReader } from "@/lib/social";

export async function GET() {
  try {
    await ensureReady();
    const user = await getSessionUser();
    return json({ signedIn: Boolean(user) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const body = await readJson<{ action?: string; username?: string; roomId?: string }>(request);
    if (body.action === "follow" && body.username) {
      await followReader(user.id, body.username);
      return json({ following: true });
    }
    if (body.action === "unfollow" && body.username) {
      await unfollowReader(user.id, body.username);
      return json({ following: false });
    }
    if (body.action === "like" && body.roomId) return json(await toggleRoomLike(user.id, body.roomId));
    if (body.action === "bookmark" && body.roomId) return json(await toggleRoomBookmark(user.id, body.roomId));
    return json({ error: "Unknown social action." }, 400);
  } catch (error) {
    return errorResponse(error);
  }
}
