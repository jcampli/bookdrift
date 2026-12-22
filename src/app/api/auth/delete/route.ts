import { cookies } from "next/headers";
import { clearSessionCookie, destroySession, requireUser, SESSION_COOKIE } from "@/lib/auth";
import { deleteAccount } from "@/lib/account";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, rateLimitRequest, readJson } from "@/lib/http";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    if (!rateLimitRequest(request, "auth-delete", 6, 15 * 60 * 1000)) return json({ error: "Too many attempts" }, 429);
    const user = await requireUser();
    const body = await readJson<{ confirm?: string }>(request);
    if ((body.confirm ?? "").trim().toUpperCase() !== "DELETE") {
      return json({ error: "Type DELETE to confirm account deletion." }, 400);
    }
    const jar = await cookies();
    await destroySession(jar.get(SESSION_COOKIE)?.value);
    await deleteAccount(user.id);
    return json({ ok: true }, 200, { "Set-Cookie": clearSessionCookie() });
  } catch (error) {
    return errorResponse(error);
  }
}
