import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";
import { addToLibrary, listLibrary } from "@/lib/library";
import { materializeHit, type SearchHit } from "@/lib/search";

export async function GET() {
  try {
    await ensureReady();
    const user = await requireUser();
    return json({ books: await listLibrary(user.id) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const body = await readJson<{ hit?: SearchHit; workId?: string; editionId?: string; status?: string }>(request);
    if (body.workId) {
      const book = await addToLibrary(user.id, body.workId, body.editionId ?? null, body.status ?? "want_to_read");
      return json({ book });
    }
    if (!body.hit?.title) return json({ error: "Choose a book to add." }, 400);
    const ids = await materializeHit(body.hit);
    const book = await addToLibrary(user.id, ids.workId, ids.editionId, body.status ?? "want_to_read");
    return json({ book });
  } catch (error) {
    return errorResponse(error);
  }
}
