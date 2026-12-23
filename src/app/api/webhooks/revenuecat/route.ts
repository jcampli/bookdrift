import { ensureReady } from "@/lib/boot";
import { json } from "@/lib/http";
import { applyWebhookEvent, webhookAuthorized } from "@/lib/revenuecat-server";

export async function POST(request: Request) {
  if (!webhookAuthorized(request.headers.get("authorization"))) {
    return json({ error: "Unauthorized" }, 401);
  }
  try {
    await ensureReady();
    const payload = await request.json() as { event?: Record<string, unknown> };
    const event = (payload.event ?? payload) as {
      id?: string;
      type?: string;
      app_user_id?: string;
      original_app_user_id?: string;
      aliases?: string[];
      product_id?: string;
      entitlement_ids?: string[] | null;
      entitlement_id?: string | null;
      expiration_at_ms?: number | null;
      cancel_reason?: string | null;
    };
    const result = await applyWebhookEvent(event);
    return json({ received: true, userId: result.userId });
  } catch (error) {
    console.error(error);
    return json({ error: "Webhook could not be processed." }, 500);
  }
}
