import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";
import { editionsForWork, getLibraryItem, updateLibraryItem } from "@/lib/library";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await ensureReady();
    const user = await requireUser();
    const { id } = await context.params;
    const book = await getLibraryItem(user.id, id);
    if (!book) return json({ error: "Book not found" }, 404);
    return json({ book, editions: await editionsForWork(book.workId) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const { id } = await context.params;
    const body = await readJson<{
      status?: string;
      rating?: number | null;
      progress?: number;
      progressPercent?: number;
      currentPage?: number | null;
      totalPages?: number | null;
      notes?: string;
      editionId?: string;
      owned?: boolean;
      loved?: boolean;
    }>(request);
    const book = await updateLibraryItem(user.id, id, body);
    return json({ book });
  } catch (error) {
    return errorResponse(error);
  }
}
