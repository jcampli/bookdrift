import { timingSafeEqual } from "node:crypto";
import { activateLifetime, activatePlus, billingState, unlockPack } from "./billing-state";
import { PLUS_ENTITLEMENT, isLifetimeProduct, isPlusProduct, normalizeProductId, packIdForProduct } from "./billing/products";
import { newId, nowIso, parseJson, query, queryOne } from "./db";

export type EntitlementSnapshot = {
  plus: boolean;
  plusStatus: string;
  plusProductId: string;
  plusExpiresAt: string | null;
  packs: string[];
};

type SubscriberResponse = {
  subscriber?: {
    entitlements?: Record<string, { expires_date?: string | null; product_identifier?: string | null }>;
    non_subscriptions?: Record<string, unknown[]>;
    subscriptions?: Record<string, { expires_date?: string | null; unsubscribe_detected_at?: string | null }>;
  };
};

type WebhookEvent = {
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

const REFUND_REASONS = new Set(["CUSTOMER_SUPPORT", "DEVELOPER_INITIATED"]);

export function revenueCatSecret(): string {
  return process.env.REVENUECAT_SECRET_API_KEY?.trim() ?? "";
}

export function revenueCatWebhookSecret(): string {
  return process.env.REVENUECAT_WEBHOOK_SECRET?.trim() ?? "";
}

export function webhookAuthorized(header: string | null): boolean {
  const secret = revenueCatWebhookSecret();
  if (!secret || !header) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

function entitlementActive(expiresDate: string | null | undefined): boolean {
  if (!expiresDate) return true;
  const expires = Date.parse(expiresDate);
  return Number.isFinite(expires) && expires > Date.now();
}

export function snapshotFromSubscriber(payload: SubscriberResponse): EntitlementSnapshot {
  const subscriber = payload.subscriber ?? {};
  const entitlement = subscriber.entitlements?.[PLUS_ENTITLEMENT];
  const plus = Boolean(entitlement && entitlementActive(entitlement.expires_date));
  const packs = new Set<string>();
  let lifetime = false;
  for (const productId of Object.keys(subscriber.non_subscriptions ?? {})) {
    if (isLifetimeProduct(productId)) lifetime = true;
    const packId = packIdForProduct(productId);
    if (packId) packs.add(packId);
  }
  if (lifetime || (entitlement && isLifetimeProduct(entitlement.product_identifier) && entitlementActive(entitlement.expires_date))) {
    return {
      plus: true,
      plusStatus: "lifetime",
      plusProductId: "bookdrift_plus_lifetime",
      plusExpiresAt: null,
      packs: [...packs],
    };
  }
  let plusProductId = normalizeProductId(entitlement?.product_identifier);
  let plusExpiresAt = entitlement?.expires_date ?? null;
  if (!plus) {
    for (const [productId, subscription] of Object.entries(subscriber.subscriptions ?? {})) {
      if (!isPlusProduct(productId) || !entitlementActive(subscription.expires_date)) continue;
      plusProductId = normalizeProductId(productId);
      plusExpiresAt = subscription.expires_date ?? null;
      return {
        plus: true,
        plusStatus: subscription.unsubscribe_detected_at ? "cancelled" : "active",
        plusProductId,
        plusExpiresAt,
        packs: [...packs],
      };
    }
  }
  return {
    plus,
    plusStatus: plus ? "active" : "inactive",
    plusProductId: plus ? plusProductId : "",
    plusExpiresAt: plus ? plusExpiresAt : null,
    packs: [...packs],
  };
}

export async function fetchRevenueCatSubscriber(appUserId: string): Promise<EntitlementSnapshot> {
  const secret = revenueCatSecret();
  if (!secret) {
    const error = new Error("RevenueCat secret API key is not configured.");
    (error as Error & { status: number }).status = 503;
    throw error;
  }
  const response = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(appUserId)}`, {
    headers: {
      Authorization: `Bearer ${secret}`,
      Accept: "application/json",
    },
  });
  if (!response.ok) {
    const error = new Error("RevenueCat could not verify those purchases.");
    (error as Error & { status: number }).status = 502;
    throw error;
  }
  return snapshotFromSubscriber(await response.json() as SubscriberResponse);
}

async function readStorePacks(userId: string): Promise<string[]> {
  const row = await queryOne<{ packs: string | null }>("SELECT packs FROM billing_customers WHERE user_id = ?", [userId]);
  return parseJson<string[]>(row?.packs, []);
}

export async function applyEntitlementSnapshot(userId: string, snapshot: EntitlementSnapshot): Promise<void> {
  const user = await queryOne<{ decor_packs: string | null }>("SELECT decor_packs FROM users WHERE id = ?", [userId]);
  if (!user) return;
  const previousStorePacks = await readStorePacks(userId);
  const currentPacks = parseJson<string[]>(user.decor_packs, []);
  const kept = currentPacks.filter((pack) => !previousStorePacks.includes(pack));
  const nextPacks = [...new Set([...kept, ...snapshot.packs])];
  const plan = !snapshot.plus ? "free" : snapshot.plusStatus === "lifetime" || isLifetimeProduct(snapshot.plusProductId) ? "lifetime" : "plus";
  await query("UPDATE users SET plan = ?, decor_packs = ? WHERE id = ?", [
    plan,
    JSON.stringify(nextPacks),
    userId,
  ]);
  const stamp = nowIso();
  const existing = await queryOne<{ user_id: string }>("SELECT user_id FROM billing_customers WHERE user_id = ?", [userId]);
  if (existing) {
    await query(
      `UPDATE billing_customers
       SET revenuecat_app_user_id = ?, plus_active = ?, plus_status = ?, plus_product_id = ?, plus_expires_at = ?, packs = ?, updated_at = ?
       WHERE user_id = ?`,
      [userId, snapshot.plus ? 1 : 0, snapshot.plusStatus, snapshot.plusProductId, snapshot.plusExpiresAt, JSON.stringify(snapshot.packs), stamp, userId],
    );
    return;
  }
  await query(
    `INSERT INTO billing_customers
      (user_id, revenuecat_app_user_id, plus_active, plus_status, plus_product_id, plus_expires_at, packs, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [userId, userId, snapshot.plus ? 1 : 0, snapshot.plusStatus, snapshot.plusProductId, snapshot.plusExpiresAt, JSON.stringify(snapshot.packs), stamp],
  );
}

async function resolveUserId(event: WebhookEvent): Promise<string | null> {
  const candidates = [event.app_user_id, event.original_app_user_id, ...(event.aliases ?? [])]
    .map((value) => value?.trim() ?? "")
    .filter(Boolean);
  for (const candidate of candidates) {
    const user = await queryOne<{ id: string }>("SELECT id FROM users WHERE id = ?", [candidate]);
    if (user) return user.id;
  }
  return null;
}

async function setPlusStatus(userId: string, status: string, productId: string, expiresAt: string | null, active: boolean): Promise<void> {
  const lifetime = active && (status === "lifetime" || isLifetimeProduct(productId));
  if (lifetime) await activateLifetime(userId);
  else if (active) await activatePlus(userId);
  else await query("UPDATE users SET plan = 'free' WHERE id = ?", [userId]);
  const packs = await readStorePacks(userId);
  await applyEntitlementSnapshot(userId, {
    plus: active,
    plusStatus: lifetime ? "lifetime" : status,
    plusProductId: active ? (lifetime ? "bookdrift_plus_lifetime" : productId) : "",
    plusExpiresAt: active && !lifetime ? expiresAt : null,
    packs,
  });
}

async function currentPlan(userId: string): Promise<string> {
  const row = await queryOne<{ plan: string | null }>("SELECT plan FROM users WHERE id = ?", [userId]);
  return row?.plan ?? "free";
}

async function revokePack(userId: string, packId: string): Promise<void> {
  const user = await queryOne<{ decor_packs: string | null }>("SELECT decor_packs FROM users WHERE id = ?", [userId]);
  const packs = parseJson<string[]>(user?.decor_packs, []).filter((pack) => pack !== packId);
  await query("UPDATE users SET decor_packs = ? WHERE id = ?", [JSON.stringify(packs), userId]);
  const storePacks = (await readStorePacks(userId)).filter((pack) => pack !== packId);
  const customer = await queryOne<{ plus_active: number; plus_status: string; plus_product_id: string; plus_expires_at: string | null }>(
    "SELECT plus_active, plus_status, plus_product_id, plus_expires_at FROM billing_customers WHERE user_id = ?",
    [userId],
  );
  const plan = await queryOne<{ plan: string | null }>("SELECT plan FROM users WHERE id = ?", [userId]);
  const plus = customer ? customer.plus_active === 1 : plan?.plan === "plus" || plan?.plan === "lifetime";
  const lifetime = customer?.plus_status === "lifetime" || plan?.plan === "lifetime";
  await applyEntitlementSnapshot(userId, {
    plus,
    plusStatus: lifetime ? "lifetime" : customer?.plus_status ?? (plus ? "active" : "inactive"),
    plusProductId: lifetime ? "bookdrift_plus_lifetime" : customer?.plus_product_id ?? "",
    plusExpiresAt: lifetime ? null : customer?.plus_expires_at ?? null,
    packs: storePacks,
  });
}

export async function applyWebhookEvent(event: WebhookEvent): Promise<{ handled: boolean; userId: string | null }> {
  const eventId = event.id?.trim() || newId();
  const existing = await queryOne<{ id: string }>("SELECT id FROM billing_events WHERE event_id = ?", [eventId]);
  if (existing) return { handled: true, userId: null };

  const userId = await resolveUserId(event);
  const type = event.type ?? "";
  const productId = normalizeProductId(event.product_id);
  const expiresAt = event.expiration_at_ms ? new Date(event.expiration_at_ms).toISOString() : null;
  const packId = packIdForProduct(productId);
  const plusEvent = isPlusProduct(productId) || (event.entitlement_ids ?? []).includes(PLUS_ENTITLEMENT) || event.entitlement_id === PLUS_ENTITLEMENT;

  if (userId) {
    if (revenueCatSecret() && ["INITIAL_PURCHASE", "RENEWAL", "NON_RENEWING_PURCHASE", "UNCANCELLATION", "EXPIRATION", "CANCELLATION"].includes(type)) {
      const snapshot = await fetchRevenueCatSubscriber(userId);
      await applyEntitlementSnapshot(userId, snapshot);
    } else if (type === "INITIAL_PURCHASE" || type === "RENEWAL" || type === "UNCANCELLATION") {
      if (isLifetimeProduct(productId)) await setPlusStatus(userId, "lifetime", productId, null, true);
      else if (plusEvent) await setPlusStatus(userId, "active", productId, expiresAt, true);
      if (packId) await unlockPack(userId, packId);
    } else if (type === "NON_RENEWING_PURCHASE") {
      if (packId) await unlockPack(userId, packId);
      if (isLifetimeProduct(productId) || plusEvent) {
        await setPlusStatus(userId, isLifetimeProduct(productId) ? "lifetime" : "active", productId, isLifetimeProduct(productId) ? null : expiresAt, true);
      }
    } else if (type === "CANCELLATION") {
      if (packId) await revokePack(userId, packId);
      else if (isLifetimeProduct(productId) && REFUND_REASONS.has(event.cancel_reason ?? "")) await setPlusStatus(userId, "refunded", productId, null, false);
      else if (plusEvent && REFUND_REASONS.has(event.cancel_reason ?? "") && (await currentPlan(userId)) !== "lifetime") await setPlusStatus(userId, "refunded", productId, expiresAt, false);
      else if (plusEvent && (await currentPlan(userId)) !== "lifetime") await setPlusStatus(userId, "cancelled", productId, expiresAt, true);
    } else if (type === "EXPIRATION") {
      if (plusEvent && !isLifetimeProduct(productId) && (await currentPlan(userId)) !== "lifetime") {
        await setPlusStatus(userId, "expired", productId, expiresAt, false);
      }
    }
  }

  await query(
    `INSERT INTO billing_events (id, event_id, user_id, event_type, product_id, payload, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(event_id) DO NOTHING`,
    [newId(), eventId, userId, type || "UNKNOWN", productId, JSON.stringify(event), nowIso()],
  );
  return { handled: true, userId };
}

export async function syncUserFromRevenueCat(userId: string) {
  if (!revenueCatSecret()) {
    return { verified: false, billing: await billingState(userId) };
  }
  const snapshot = await fetchRevenueCatSubscriber(userId);
  await applyEntitlementSnapshot(userId, snapshot);
  return { verified: true, billing: await billingState(userId) };
}
