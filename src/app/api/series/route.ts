import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { errorResponse, json } from "@/lib/http";
import { seriesAlerts, seriesProgress } from "@/lib/series";

export async function GET() {
  try {
    await ensureReady();
    const user = await requireUser();
    return json({ series: await seriesProgress(user.id), alerts: await seriesAlerts(user.id) });
  } catch (error) {
    return errorResponse(error);
  }
}
