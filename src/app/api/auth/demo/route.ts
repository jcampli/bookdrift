import { authenticate, createSession, sessionCookie } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json } from "@/lib/http";
import { DEMO_PASSWORD } from "@/lib/seed";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await authenticate("demo", DEMO_PASSWORD);
    if (!user) return json({ error: "Demo shelf is not ready." }, 503);
    const token = await createSession(user.id);
    return json({ user }, 200, { "Set-Cookie": sessionCookie(token) });
  } catch (error) {
    return errorResponse(error);
  }
}
