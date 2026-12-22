import { ensureReady } from "@/lib/boot";
import { clientIp, errorResponse, json, rateLimit } from "@/lib/http";
import { lookupIsbn } from "@/lib/search";

export async function GET(request: Request) {
  try {
    await ensureReady();
    if (!rateLimit(`isbn:${clientIp(request)}`, 30, 60 * 1000)) return json({ error: "Slow down a moment." }, 429);
    const isbn = new URL(request.url).searchParams.get("isbn") ?? "";
    const hit = await lookupIsbn(isbn);
    if (!hit) return json({ error: "No book matched that ISBN." }, 404);
    return json({ hit });
  } catch (error) {
    return errorResponse(error);
  }
}
