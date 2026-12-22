import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { errorResponse, json, rateLimitRequest } from "@/lib/http";
import { localCatalogSearch, lookupIsbn, searchBooks } from "@/lib/search";

export async function handleBookSearch(request: Request) {
  try {
    await ensureReady();
    await requireUser();
    if (!rateLimitRequest(request, "books-search", 40, 60 * 1000)) return json({ error: "Slow down a moment." }, 429);
    const q = new URL(request.url).searchParams.get("q") ?? "";
    const remote = await searchBooks(q);
    const local = await localCatalogSearch(q);
    const seen = new Set(remote.map((hit) => hit.title.toLowerCase()));
    const hits = [...remote, ...local.filter((hit) => !seen.has(hit.title.toLowerCase()))].slice(0, 16);
    return json({ hits });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function handleIsbnLookup(request: Request) {
  try {
    await ensureReady();
    await requireUser();
    if (!rateLimitRequest(request, "books-isbn", 30, 60 * 1000)) return json({ error: "Slow down a moment." }, 429);
    const isbn = new URL(request.url).searchParams.get("isbn") ?? "";
    const hit = await lookupIsbn(isbn);
    if (!hit) return json({ error: "No book matched that ISBN." }, 404);
    return json({ hit });
  } catch (error) {
    return errorResponse(error);
  }
}
