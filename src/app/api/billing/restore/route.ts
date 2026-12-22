import { requireUser } from "@/lib/auth";
import { billingState } from "@/lib/billing-state";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json } from "@/lib/http";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    return json({ billing: await billingState(user.id), restored: true });
  } catch (error) {
    return errorResponse(error);
  }
}
