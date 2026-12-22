import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, clientIp, errorResponse, json, rateLimit } from "@/lib/http";
import { matchTitles, parseImageDataUrl, recognizeShelf, shelfScanConfigured } from "@/lib/shelf-scan";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    if (!rateLimit(`shelf-scan:${user.id}:${clientIp(request)}`, 12, 60_000)) {
      return json({ error: "Slow down a moment." }, 429);
    }

    const contentType = request.headers.get("content-type") ?? "";
    let image = "";
    let titles: string[] = [];

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("image");
      const rawTitles = form.get("titles");
      if (typeof rawTitles === "string") titles = rawTitles.split("\n");
      if (file instanceof File) {
        if (file.size > 4_500_000) return json({ error: "That photo is larger than 4 MB." }, 413);
        const buffer = Buffer.from(await file.arrayBuffer());
        const mime = file.type === "image/png" || file.type === "image/webp" ? file.type : "image/jpeg";
        image = `data:${mime};base64,${buffer.toString("base64")}`;
      }
    } else {
      const text = await request.text();
      if (text.length > 6_500_000) return json({ error: "That photo is too large." }, 413);
      const body = JSON.parse(text || "{}") as { image?: string; titles?: string[] };
      image = body.image ?? "";
      titles = Array.isArray(body.titles) ? body.titles : [];
    }

    if (titles.length) {
      const matches = await matchTitles(titles.map((title) => ({ title })));
      return json({ mode: shelfScanConfigured() ? "recognized" : "manual_assist", matches });
    }

    if (!image) return json({ error: "Add a shelf photo or a list of titles." }, 400);
    const dataUrl = parseImageDataUrl(image);
    if (!dataUrl) return json({ error: "Use a JPEG, PNG, or WebP shelf photo." }, 400);

    if (!shelfScanConfigured()) {
      return json({
        mode: "manual_assist",
        matches: [],
        note: "Set OPENAI_API_KEY to enable automatic AI spine recognition.",
      });
    }

    const books = await recognizeShelf(dataUrl);
    const matches = await matchTitles(books);
    return json({ mode: "recognized", matches });
  } catch (error) {
    return errorResponse(error);
  }
}
