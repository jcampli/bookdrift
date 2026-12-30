import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";
import { addToLibrary, getLibraryItem, listLibrary, updateLibraryItem } from "@/lib/library";
import { materializeHit, type SearchHit } from "@/lib/search";
import { firstOpenSlot, placeBook } from "@/lib/shelves";

export async function GET() {
  const started = Date.now();
  try {
    await ensureReady();
    const user = await requireUser();
    const books = await listLibrary(user.id);
    return json(
      { books },
      200,
      { "Server-Timing": `library;dur=${Date.now() - started}` },
    );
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
      hit?: SearchHit;
      workId?: string;
      editionId?: string;
      status?: string;
      owned?: boolean;
      roomId?: string;
      shelfId?: string;
      slotIndex?: number;
      format?: string;
    }>(request);
    let book;
    if (body.workId) {
      book = await addToLibrary(user.id, body.workId, body.editionId ?? null, body.status ?? "want_to_read");
    } else if (body.hit?.title) {
      const ids = await materializeHit(body.hit);
      book = await addToLibrary(user.id, ids.workId, ids.editionId, body.status ?? "want_to_read");
    } else {
      return json({ error: "Choose a book to add." }, 400);
    }
    if (body.owned || body.roomId || body.format) {
      book = await updateLibraryItem(user.id, book.itemId, {
        owned: body.owned || body.roomId ? true : undefined,
        status: body.status ?? book.status,
        format: body.format,
      });
    }
    if (body.roomId) {
      const slot = body.shelfId && typeof body.slotIndex === "number"
        ? { shelfId: body.shelfId, slotIndex: body.slotIndex, faceOut: false }
        : await firstOpenSlot(user.id, body.roomId);
      if (slot) await placeBook(user.id, book.itemId, slot.shelfId, slot.slotIndex, slot.faceOut);
      book = (await getLibraryItem(user.id, book.itemId)) ?? book;
    }
    return json({ book });
  } catch (error) {
    return errorResponse(error);
  }
}
