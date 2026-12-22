import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";
import { listLibrary } from "@/lib/library";
import { listUnlocks } from "@/lib/milestones";
import { createRoomFromTemplate, listRooms } from "@/lib/shelves";

export async function GET() {
  try {
    await ensureReady();
    const user = await requireUser();
    const [rooms, books, trinkets] = await Promise.all([listRooms(user.id), listLibrary(user.id), listUnlocks(user.id)]);
    return json({ rooms, books, trinkets });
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
    const id = await createRoomFromTemplate(user.id, body.name?.trim() || "New room", body.templateId || "sunlit-loft");
    return json({ id, rooms: await listRooms(user.id) });
  } catch (error) {
    return errorResponse(error);
  }
}
