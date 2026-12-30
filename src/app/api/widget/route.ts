import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { errorResponse, json } from "@/lib/http";
import { listLibrary } from "@/lib/library";
import { widgetSnapshotFromBooks } from "@/lib/widget-snapshot";

export async function GET() {
  try {
    await ensureReady();
    const user = await requireUser();
    return json({ snapshot: widgetSnapshotFromBooks(await listLibrary(user.id)) });
  } catch (error) {
    return errorResponse(error);
  }
}
