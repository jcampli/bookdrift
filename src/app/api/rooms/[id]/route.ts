import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";
import { autoArrange, deleteRoom, listRooms, updateRoom } from "@/lib/shelves";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const { id } = await context.params;
    const body = await readJson<Record<string, string | string[]>>(request);
    await updateRoom(user.id, id, body);
    return json({ rooms: await listRooms(user.id) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const { id } = await context.params;
    const placed = await autoArrange(user.id, id);
    return json({ placed });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const { id } = await context.params;
    await deleteRoom(user.id, id);
    return json({ rooms: await listRooms(user.id) });
  } catch (error) {
    return errorResponse(error);
  }
}
