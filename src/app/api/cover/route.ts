import { errorResponse, json } from "@/lib/http";

const ALLOWED = new Set(["covers.openlibrary.org", "books.google.com", "books.googleusercontent.com"]);

export async function GET(request: Request) {
  try {
    const raw = new URL(request.url).searchParams.get("url") ?? "";
    let target: URL;
    try {
      target = new URL(raw);
    } catch {
      return json({ error: "Cover URL is missing." }, 400);
    }
    if (target.protocol !== "https:" || !ALLOWED.has(target.hostname)) {
      return json({ error: "That cover host is not allowed." }, 400);
    }
    const upstream = await fetch(target, { redirect: "follow" });
    if (!upstream.ok) return json({ error: "Cover unavailable." }, 404);
    const type = upstream.headers.get("content-type") || "image/jpeg";
    if (!type.startsWith("image/")) return json({ error: "Cover unavailable." }, 404);
    const bytes = await upstream.arrayBuffer();
    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
