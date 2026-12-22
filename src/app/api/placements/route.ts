import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";
import { placeBook, unplaceBook } from "@/lib/shelves";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const body = await readJson<{ itemId?: string; shelfId?: string; slotIndex?: number; faceOut?: boolean; unplace?: boolean }>(request);
    if (!body.itemId) return json({ error: "Choose a book." }, 400);
    if (body.unplace) {
      await unplaceBook(user.id, body.itemId);
      return json({ ok: true });
    }
    if (!body.shelfId || typeof body.slotIndex !== "number") return json({ error: "Choose a shelf slot." }, 400);
    await placeBook(user.id, body.itemId, body.shelfId, body.slotIndex, Boolean(body.faceOut));
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
