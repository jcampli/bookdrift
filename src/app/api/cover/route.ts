import { errorResponse, json } from "@/lib/http";

const ALLOWED = new Set(["covers.openlibrary.org", "books.google.com", "books.googleusercontent.com"]);
const COVER_CACHE = "public, max-age=31536000, s-maxage=31536000, stale-while-revalidate=86400, immutable";

function coverHeaders(type: string, timing: string): HeadersInit {
  return {
    "Content-Type": type,
    "Cache-Control": COVER_CACHE,
    "CDN-Cache-Control": "public, s-maxage=31536000, stale-while-revalidate=86400",
    "Cloudflare-CDN-Cache-Control": "public, s-maxage=31536000",
    "Surrogate-Control": "public, max-age=31536000",
    Vary: "Accept-Encoding",
    "Server-Timing": timing,
  };
}
const CACHE_LIMIT = 48;
const memory = new Map<string, { type: string; bytes: Buffer; at: number }>();

type CoverSize = "shelf" | "close" | "full";

function cacheGet(key: string) {
  const hit = memory.get(key);
  if (!hit) return null;
  memory.delete(key);
  memory.set(key, hit);
  return hit;
}

function cacheSet(key: string, value: { type: string; bytes: Buffer }) {
  memory.set(key, { ...value, at: Date.now() });
  while (memory.size > CACHE_LIMIT) {
    const oldest = memory.keys().next().value;
    if (!oldest) break;
    memory.delete(oldest);
  }
}

function sizeOf(raw: string | null): CoverSize {
  if (raw === "shelf" || raw === "close") return raw;
  return "full";
}

async function shrink(bytes: Buffer, size: CoverSize): Promise<{ type: string; bytes: Buffer }> {
  if (size === "full") return { type: "image/jpeg", bytes };
  try {
    const sharp = (await import("sharp")).default;
    const width = size === "shelf" ? 240 : 800;
    const output = await sharp(bytes, { failOn: "none" })
      .rotate()
      .resize({ width, height: Math.round(width * 1.6), fit: "inside", withoutEnlargement: true })
      .webp({ quality: size === "shelf" ? 72 : 80 })
      .toBuffer();
    return { type: "image/webp", bytes: output };
  } catch {
    return { type: "image/jpeg", bytes };
  }
}

export async function GET(request: Request) {
  const started = Date.now();
  try {
    const params = new URL(request.url).searchParams;
    const raw = params.get("url") ?? "";
    const size = sizeOf(params.get("size"));
    let target: URL;
    try {
      target = new URL(raw);
    } catch {
      return json({ error: "Cover URL is missing." }, 400);
    }
    if (target.protocol !== "https:" || !ALLOWED.has(target.hostname)) {
      return json({ error: "That cover host is not allowed." }, 400);
    }
    const key = `${size}:${target.toString()}`;
    const cached = cacheGet(key);
    if (cached) {
      return new Response(new Uint8Array(cached.bytes), {
        status: 200,
        headers: coverHeaders(cached.type, `cover;dur=${Date.now() - started};desc="memory"`),
      });
    }
    const upstreamStarted = Date.now();
    const upstream = await fetch(target, { redirect: "follow", signal: AbortSignal.timeout(8000) });
    if (!upstream.ok) return json({ error: "Cover unavailable." }, 404);
    const type = upstream.headers.get("content-type") || "image/jpeg";
    if (!type.startsWith("image/")) return json({ error: "Cover unavailable." }, 404);
    const original = Buffer.from(await upstream.arrayBuffer());
    if (original.byteLength > 4_000_000) return json({ error: "Cover unavailable." }, 404);
    const shrunk = await shrink(original, size);
    const stored = { type: size === "full" ? type : shrunk.type, bytes: shrunk.bytes };
    cacheSet(key, stored);
    return new Response(new Uint8Array(stored.bytes), {
      status: 200,
      headers: coverHeaders(stored.type, `cover;dur=${Date.now() - started}, upstream;dur=${Date.now() - upstreamStarted}`),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
