import { authenticate, createSession, sessionCookie } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, clientIp, errorResponse, json, rateLimit, readJson } from "@/lib/http";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    if (!rateLimit(`login:${clientIp(request)}`, 12, 15 * 60 * 1000)) return json({ error: "Too many attempts" }, 429);
    const body = await readJson<{ login?: string; password?: string }>(request);
    const user = await authenticate(body.login ?? "", body.password ?? "");
    if (!user) return json({ error: "Those details did not match an account." }, 401);
    const token = await createSession(user.id);
    return json({ user }, 200, { "Set-Cookie": sessionCookie(token) });
  } catch (error) {
    return errorResponse(error);
  }
}
