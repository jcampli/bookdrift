import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";
import { placeBook, restorePlacements, setDisplayMode, stackBooks, unplaceBook, type PlacementSnapshot } from "@/lib/shelves";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const body = await readJson<{ itemId?: string; shelfId?: string; slotIndex?: number; faceOut?: boolean; displayMode?: string; unplace?: boolean; stackIds?: string[]; stacked?: boolean; restore?: PlacementSnapshot[] }>(request);
    if (Array.isArray(body.restore)) {
      await restorePlacements(user.id, body.restore);
      return json({ ok: true });
    }
    if (!body.itemId) return json({ error: "Choose a book." }, 400);
    if (body.unplace) {
      await unplaceBook(user.id, body.itemId);
      return json({ ok: true });
    }
    if (body.displayMode && !body.shelfId) {
      await setDisplayMode(user.id, body.itemId, body.displayMode);
      return json({ ok: true });
    }
    if (body.stacked !== undefined || body.stackIds) {
      await stackBooks(user.id, body.itemId, body.stackIds ?? [], body.stacked ?? Boolean(body.stackIds?.length));
      return json({ ok: true });
    }
    if (!body.shelfId || typeof body.slotIndex !== "number") return json({ error: "Choose a shelf slot." }, 400);
    await placeBook(user.id, body.itemId, body.shelfId, body.slotIndex, Boolean(body.faceOut), body.displayMode as "spine" | "face" | "edges" | undefined);
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
