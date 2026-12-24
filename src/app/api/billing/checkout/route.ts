import { requireUser } from "@/lib/auth";
import { activateLifetime, activatePlus, billingState, DECOR_PACKS, nativeCheckoutBlocked, packPriceId, stripeConfigured, unlockPack } from "@/lib/billing-state";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";

const AMOUNTS: Record<string, { amount: number; name: string; mode: "subscription" | "payment"; interval?: "month" | "year" }> = {
  plus_month: { amount: 399, name: "Bookdrift+", mode: "subscription", interval: "month" },
  plus_year: { amount: 3499, name: "Bookdrift+ yearly", mode: "subscription", interval: "year" },
  plus_lifetime: { amount: 8999, name: "Bookdrift+ Lifetime", mode: "payment" },
};

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    if (nativeCheckoutBlocked(request)) {
      return json({ error: "Purchases in the app use the App Store or Google Play.", native: true }, 409);
    }
    const body = await readJson<{ kind?: string }>(request);
    const kind = body.kind ?? "";
    const pack = DECOR_PACKS.find((item) => item.id === kind);
    if (!AMOUNTS[kind] && !pack) return json({ error: "Choose a plan or decor pack." }, 400);

    if (!stripeConfigured()) {
      if (kind === "plus_lifetime") await activateLifetime(user.id);
      else if (kind.startsWith("plus_")) await activatePlus(user.id);
      else await unlockPack(user.id, kind);
      return json({ preview: true, billing: await billingState(user.id) });
    }

    const origin = process.env.APP_URL?.trim() || new URL(request.url).origin;
    const params = new URLSearchParams();
    const priced = AMOUNTS[kind] ?? { amount: pack?.amount ?? 199, name: pack?.name ?? "Decor pack", mode: "payment" as const };
    params.set("mode", priced.mode);
    params.set("success_url", `${origin}/you?checkout=success`);
    params.set("cancel_url", `${origin}/you?checkout=cancel`);
    params.set("client_reference_id", user.id);
    params.set("customer_email", user.email);
    params.set("metadata[userId]", user.id);
    params.set("metadata[kind]", kind);
    const priceId = packPriceId(kind);
    if (priceId) {
      params.set("line_items[0][price]", priceId);
      params.set("line_items[0][quantity]", "1");
    } else {
      params.set("line_items[0][quantity]", "1");
      params.set("line_items[0][price_data][currency]", "usd");
      params.set("line_items[0][price_data][unit_amount]", String(priced.amount));
      params.set("line_items[0][price_data][product_data][name]", priced.name);
      if (priced.mode === "subscription" && priced.interval) {
        params.set("line_items[0][price_data][recurring][interval]", priced.interval);
      }
    }
    const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params,
    });
    const session = (await response.json()) as { url?: string; error?: { message?: string } };
    if (!response.ok || !session.url) return json({ error: session.error?.message || "Stripe checkout failed." }, 502);
    return json({ url: session.url, preview: false });
  } catch (error) {
    return errorResponse(error);
  }
}
