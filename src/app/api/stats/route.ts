import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { errorResponse, json } from "@/lib/http";
import { readingStats } from "@/lib/sessions";

export async function GET() {
  try {
    await ensureReady();
    const user = await requireUser();
    return json({ stats: await readingStats(user.id) });
  } catch (error) {
    return errorResponse(error);
  }
}
