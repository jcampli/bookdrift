import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";
import { saveReadingSession } from "@/lib/sessions";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const body = await readJson<{ itemId?: string | null; minutes?: number; startedAt?: string; pagesRead?: number }>(request);
    const minutes = Number(body.minutes);
    if (!Number.isFinite(minutes) || minutes < 1) return json({ error: "Read for at least a minute." }, 400);
    const result = await saveReadingSession(user.id, body.itemId ?? null, minutes, body.startedAt, Number(body.pagesRead) || 0);
    return json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
