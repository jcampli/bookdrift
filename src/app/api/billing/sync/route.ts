import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json } from "@/lib/http";
import { syncUserFromRevenueCat } from "@/lib/revenuecat-server";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const result = await syncUserFromRevenueCat(user.id);
    return json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
