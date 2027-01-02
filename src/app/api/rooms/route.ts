import { requireUser } from "@/lib/auth";
import { billingState } from "@/lib/billing-state";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";
import { listLibrary } from "@/lib/library";
import { listUnlocks } from "@/lib/milestones";
import { templateById } from "@/lib/rooms";
import { createRoomFromTemplate, listRooms } from "@/lib/shelves";

export async function GET() {
  const started = Date.now();
  try {
    await ensureReady();
    const user = await requireUser();
    const [rooms, books, trinkets, billing] = await Promise.all([
      listRooms(user.id),
      listLibrary(user.id),
      listUnlocks(user.id),
      billingState(user.id),
    ]);
    return json({ rooms, books, trinkets, billing }, 200, { "Server-Timing": `rooms;dur=${Date.now() - started}` });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const body = await readJson<{ name?: string; templateId?: string }>(request);
    const template = templateById(body.templateId || "sunlit-loft");
    const id = await createRoomFromTemplate(user.id, body.name?.trim() || template.name, template.id);
    return json({ id, rooms: await listRooms(user.id) });
  } catch (error) {
    return errorResponse(error);
  }
}
