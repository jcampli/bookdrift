import { cookies } from "next/headers";
import { clearSessionCookie, destroySession, SESSION_COOKIE } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, rateLimitRequest } from "@/lib/http";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    if (!rateLimitRequest(request, "auth-logout", 30, 15 * 60 * 1000)) return json({ error: "Too many attempts" }, 429);
    const jar = await cookies();
    await destroySession(jar.get(SESSION_COOKIE)?.value);
    return json({ ok: true }, 200, { "Set-Cookie": clearSessionCookie() });
  } catch (error) {
    return errorResponse(error);
  }
}
