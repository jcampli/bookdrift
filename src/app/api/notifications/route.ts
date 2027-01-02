import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";
import { listNotifications, markNotificationsRead } from "@/lib/notifications";

export async function GET() {
  try {
    await ensureReady();
    const user = await requireUser();
    const notifications = await listNotifications(user.id);
    return json({ notifications, unread: notifications.filter((item) => !item.read).length });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const body = await readJson<{ id?: string }>(request);
    await markNotificationsRead(user.id, body.id);
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
