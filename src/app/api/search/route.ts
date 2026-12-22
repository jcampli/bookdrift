import { ensureReady } from "@/lib/boot";
import { clientIp, errorResponse, json, rateLimit } from "@/lib/http";
import { localCatalogSearch, searchBooks } from "@/lib/search";

export async function GET(request: Request) {
  try {
    await ensureReady();
    if (!rateLimit(`search:${clientIp(request)}`, 40, 60 * 1000)) return json({ error: "Slow down a moment." }, 429);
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
