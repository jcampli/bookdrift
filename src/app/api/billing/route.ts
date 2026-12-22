import { requireUser } from "@/lib/auth";
import { billingState, DECOR_PACKS, resetFreePlan } from "@/lib/billing-state";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";

export async function GET() {
  try {
    await ensureReady();
    const user = await requireUser();
    return json({ billing: await billingState(user.id), packs: DECOR_PACKS });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const body = await readJson<{ action?: string }>(request);
    if (body.action === "reset") {
      await resetFreePlan(user.id);
      return json({ billing: await billingState(user.id) });
    }
    return json({ error: "Unknown billing action." }, 400);
  } catch (error) {
    return errorResponse(error);
  }
}
