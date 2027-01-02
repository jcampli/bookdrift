import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const COVER_CACHE = "public, max-age=31536000, s-maxage=31536000, stale-while-revalidate=86400, immutable";

export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  const path = request.nextUrl.pathname;
  if (path === "/api/cover" || path === "/api/cover.webp") {
    response.headers.set("Cache-Control", COVER_CACHE);
    response.headers.set("CDN-Cache-Control", "public, s-maxage=31536000, stale-while-revalidate=86400");
    response.headers.set("Cloudflare-CDN-Cache-Control", "public, s-maxage=31536000");
    response.headers.delete("Set-Cookie");
    response.headers.set("Vary", "Accept-Encoding");
  }
  return response;
}

export const config = {
  matcher: ["/api/cover", "/api/cover.webp"],
};
