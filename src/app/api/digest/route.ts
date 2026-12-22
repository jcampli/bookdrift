import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { buildDigest, sendDigest } from "@/lib/email";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";

export async function GET() {
  try {
    await ensureReady();
    const user = await requireUser();
    return json({ digest: await buildDigest(user.id, user.displayName) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    await readJson(request).catch(() => ({}));
    const digest = await buildDigest(user.id, user.displayName);
    const result = await sendDigest(user.email, digest);
    return json({ digest, result });
  } catch (error) {
    return errorResponse(error);
  }
}
