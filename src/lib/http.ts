import { NextResponse } from "next/server";

const buckets = new Map<string, { count: number; reset: number }>();

export function json(data: unknown, status = 200, headers?: HeadersInit): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store", ...headers },
  });
}

export function errorResponse(error: unknown): NextResponse {
  const status = typeof error === "object" && error && "status" in error ? Number((error as { status: number }).status) : 500;
  const message = error instanceof Error ? error.message : "Something went wrong";
  if (status >= 500) console.error(error);
  const payload: { error: string; code?: string; limit?: number } = { error: status >= 500 ? "Something went wrong" : message };
  if (typeof error === "object" && error && "code" in error && typeof (error as { code: unknown }).code === "string") {
    payload.code = (error as { code: string }).code;
  }
  if (typeof error === "object" && error && "limit" in error && typeof (error as { limit: unknown }).limit === "number") {
    payload.limit = (error as { limit: number }).limit;
  }
  return json(payload, status >= 400 ? status : 500);
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return "unknown";
}

export function sessionRateKey(request: Request): string {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(/(?:^|;\s*)bookdrift_session=([^;]+)/);
  return match?.[1]?.slice(0, 24) || "anon";
}

export function rateLimitRequest(request: Request, action: string, limit: number, windowMs: number): boolean {
  const ipOk = rateLimit(`${action}:ip:${clientIp(request)}`, limit, windowMs);
  const sessionOk = rateLimit(`${action}:session:${sessionRateKey(request)}`, limit, windowMs);
  return ipOk && sessionOk;
}

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  if (current.count >= limit) return false;
  current.count += 1;
  return true;
}

export function assertSameOrigin(request: Request): void {
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return;
  if (site && site !== "same-origin" && site !== "none") {
    const error = new Error("Cross-site request blocked");
    (error as Error & { status: number }).status = 403;
    throw error;
  }
  const origin = request.headers.get("origin");
  if (!origin) {
    const error = new Error("Cross-site request blocked");
    (error as Error & { status: number }).status = 403;
    throw error;
  }
}

export async function readJson<T>(request: Request): Promise<T> {
  const text = await request.text();
  if (text.length > 1_500_000) {
    const error = new Error("Request is too large");
    (error as Error & { status: number }).status = 413;
    throw error;
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    const error = new Error("Invalid JSON");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
}
