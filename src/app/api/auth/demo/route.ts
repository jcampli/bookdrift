import { createSession, sessionCookie, userByUsername } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, clientIp, errorResponse, json, rateLimit } from "@/lib/http";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    if (!rateLimit(`demo:${clientIp(request)}`, 20, 15 * 60 * 1000)) return json({ error: "Too many attempts" }, 429);
    const user = await userByUsername("demo");
    if (!user) return json({ error: "Demo shelf is not ready." }, 503);
    const token = await createSession(user.id);
    return json({ user }, 200, { "Set-Cookie": sessionCookie(token) });
  } catch (error) {
    return errorResponse(error);
  }
}
