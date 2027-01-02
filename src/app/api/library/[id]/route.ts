import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";
import { cleanEdgeColor, cleanTropes, isEditionTag, isPageTabs, isSprayedEdge } from "@/lib/flair";
import { editionsForWork, getLibraryItem, updateLibraryItem } from "@/lib/library";
import { listQuotes } from "@/lib/quotes";
import { shelveOwnedBook } from "@/lib/shelves";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const started = Date.now();
  try {
    await ensureReady();
    const user = await requireUser();
    const { id } = await context.params;
    const book = await getLibraryItem(user.id, id);
    if (!book) return json({ error: "Book not found" }, 404);
    return json(
      { book, editions: await editionsForWork(book.workId), quotes: await listQuotes(user.id, id) },
      200,
      { "Server-Timing": `book;dur=${Date.now() - started}` },
    );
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
      currentChapter?: number | null;
      totalPages?: number | null;
      notes?: string;
      editionId?: string;
      owned?: boolean;
      loved?: boolean;
      sprayedEdge?: string;
      sprayedEdgeColor?: string;
      editionTag?: string;
      pageTabs?: string;
      favoriteSeal?: boolean;
      tropes?: string[];
      reflection?: string;
      seriesName?: string;
      seriesNumber?: number | null;
      seriesTotal?: number | null;
      format?: string;
      dnfPage?: number | null;
      dnfReason?: string;
      loanedTo?: string;
      loanedAt?: string | null;
      reread?: boolean;
      roomId?: string;
      placeOwned?: boolean;
    }>(request);
    if (body.sprayedEdge && !isSprayedEdge(body.sprayedEdge)) return json({ error: "Unknown sprayed edge." }, 400);
    if (body.editionTag && !isEditionTag(body.editionTag)) return json({ error: "Unknown edition tag." }, 400);
    if (body.pageTabs && !isPageTabs(body.pageTabs)) return json({ error: "Unknown page tabs." }, 400);
    if (body.sprayedEdgeColor !== undefined) body.sprayedEdgeColor = cleanEdgeColor(body.sprayedEdgeColor);
    const book = await updateLibraryItem(user.id, id, {
      ...body,
      tropes: body.tropes ? cleanTropes(body.tropes) : undefined,
      reflection: body.reflection?.slice(0, 800),
    });
    const placement = body.placeOwned && book.owned ? await shelveOwnedBook(user.id, id, body.roomId) : null;
    const placedBook = placement ? await getLibraryItem(user.id, id) : book;
    return json({ book: placedBook ?? book, placement });
  } catch (error) {
    return errorResponse(error);
  }
}
