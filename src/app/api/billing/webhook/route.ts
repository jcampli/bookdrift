import { createHmac, timingSafeEqual } from "node:crypto";
import { activateLifetime, activatePlus, unlockPack } from "@/lib/billing-state";
import { ensureReady } from "@/lib/boot";
import { json } from "@/lib/http";

function verifyStripe(payload: string, header: string | null, secret: string): boolean {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((item) => item.split("=") as [string, string]));
  const timestamp = parts.t;
  const signature = parts.v1;
  if (!timestamp || !signature) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function POST(request: Request) {
  const payload = await request.text();
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (secret && !verifyStripe(payload, request.headers.get("stripe-signature"), secret)) {
    return json({ error: "Invalid Stripe signature." }, 400);
  }
  await ensureReady();
  const event = JSON.parse(payload) as {
    type?: string;
    data?: { object?: { client_reference_id?: string; metadata?: { userId?: string; kind?: string } } };
  };
  if (event.type === "checkout.session.completed") {
    const session = event.data?.object;
    const userId = session?.metadata?.userId || session?.client_reference_id;
    const kind = session?.metadata?.kind ?? "";
    if (userId && kind === "plus_lifetime") await activateLifetime(userId);
    else if (userId && kind.startsWith("plus_")) await activatePlus(userId);
    if (userId && kind.startsWith("pack_")) await unlockPack(userId, kind);
  }
  return json({ received: true });
}
