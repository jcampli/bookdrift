import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";
import { addQuote, deleteQuote, listQuotes } from "@/lib/quotes";

export async function GET(request: Request) {
  try {
    await ensureReady();
    const user = await requireUser();
    const itemId = new URL(request.url).searchParams.get("itemId") ?? undefined;
    return json({ quotes: await listQuotes(user.id, itemId) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const body = await readJson<{ itemId?: string; body?: string; page?: number | null; deleteId?: string }>(request);
    if (body.deleteId) {
      await deleteQuote(user.id, body.deleteId);
      return json({ ok: true });
    }
    if (!body.itemId) return json({ error: "Choose a book." }, 400);
    const quote = await addQuote(user.id, body.itemId, body.body ?? "", body.page ?? null);
    return json({ quote });
  } catch (error) {
    return errorResponse(error);
  }
}
