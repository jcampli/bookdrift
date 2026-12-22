import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";
import { listRooms, sanitizeGallery, updateRoom } from "@/lib/shelves";
import { queryOne } from "@/lib/db";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const { id } = await context.params;
    const room = await queryOne<{ id: string; gallery: string | null; art: string }>(
      "SELECT id, gallery, art FROM rooms WHERE id = ? AND user_id = ?",
      [id, user.id],
    );
    if (!room) return json({ error: "Room not found" }, 404);
    const body = await readJson<{ photo?: string; frameId?: string }>(request);
    const photo = typeof body.photo === "string" ? body.photo : "";
    if (!photo.startsWith("data:image/") || photo.length > 180000) {
      return json({ error: "Choose a smaller photo." }, 400);
    }
    let parsed: unknown = [];
    try { parsed = JSON.parse(room.gallery || "[]"); } catch { parsed = []; }
    const gallery = sanitizeGallery(parsed, room.art);
    const frameId = body.frameId && gallery.some((frame) => frame.id === body.frameId) ? body.frameId : null;
    if (frameId) {
      const next = gallery.map((frame) => frame.id === frameId ? { id: frame.id, art: "photo", photo } : frame);
      await updateRoom(user.id, id, { gallery: next });
    } else if (gallery.length < 4) {
      await updateRoom(user.id, id, { gallery: [...gallery, { id: gallery.length ? `frame-${gallery.length + 1}` : "art", art: "photo", photo }] });
    } else {
      return json({ error: "This wall already holds four frames." }, 400);
    }
    return json({ rooms: await listRooms(user.id) });
  } catch (error) {
    return errorResponse(error);
  }
}
