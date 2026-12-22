import { createSession, createUser, sessionCookie, validEmail, validUsername, normalizeUsername } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { queryOne } from "@/lib/db";
import { assertSameOrigin, clientIp, errorResponse, json, rateLimit, readJson } from "@/lib/http";
import { createRoomFromTemplate } from "@/lib/shelves";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    if (!rateLimit(`signup:${clientIp(request)}`, 8, 15 * 60 * 1000)) return json({ error: "Too many attempts" }, 429);
    const body = await readJson<{ email?: string; username?: string; password?: string; displayName?: string }>(request);
    const email = (body.email ?? "").trim().toLowerCase();
    const username = normalizeUsername(body.username ?? "");
    const password = body.password ?? "";
    const displayName = (body.displayName ?? username).trim().slice(0, 40);
    if (!validEmail(email) || !validUsername(username) || password.length < 8) {
      return json({ error: "Use a valid email, a short username, and a password of at least 8 characters." }, 400);
    }
    const taken = await queryOne("SELECT id FROM users WHERE email = ? OR username = ?", [email, username]);
    if (taken) return json({ error: "That email or username is already in use." }, 409);
    const user = await createUser({ email, username, displayName, password });
    await createRoomFromTemplate(user.id, "My shelf", "sunlit-loft");
    const token = await createSession(user.id);
    return json({ user }, 200, { "Set-Cookie": sessionCookie(token) });
  } catch (error) {
    return errorResponse(error);
  }
}
