"use client";

import { useEffect, useState } from "react";
import { api } from "./api";
import { isNativeStore, productIdForCheckout, purchaseNative, restorePurchases } from "@/lib/billing";
import { FALLBACK_PRICES, IAP_PRODUCTS, NATIVE_BILLING_UNCONFIGURED } from "@/lib/billing/products";
import { PLUS_BENEFITS } from "@/lib/plus-extras";

export type BillingState = {
  plan: string;
  plus: boolean;
  bookCount: number;
  bookLimit: number | null;
  roomCount: number;
  roomLimit: number | null;
  packs: string[];
  stripeConfigured: boolean;
  previewMode: boolean;
  extras?: {
    deeperStats: boolean;
    allRecommendationReasons: boolean;
    extraFocusThemes: boolean;
  };
};

const OPTIONS = [
  { kind: "plus_month", productId: IAP_PRODUCTS.plusMonthly, name: "Monthly", note: "Rooms, packs, and the extras.", action: "Start monthly" },
  { kind: "plus_year", productId: IAP_PRODUCTS.plusAnnual, name: "Annual", note: "Two months on the house.", action: "Start yearly", badge: "Best Value" },
  { kind: "plus_lifetime", productId: IAP_PRODUCTS.plusLifetime, name: "Lifetime", note: "Pay once, yours forever.", action: "Get lifetime", badge: "Pay Once" },
] as const;

export function PlusModal({ billing, onClose, onChanged }: { billing: BillingState; onClose: () => void; onChanged: () => Promise<void> }) {
  const [native, setNative] = useState(false);
  const [notice, setNotice] = useState("");
  const [configured, setConfigured] = useState(true);
  const [prices, setPrices] = useState<Record<string, string>>({ ...FALLBACK_PRICES });
  const [selected, setSelected] = useState<(typeof OPTIONS)[number]["kind"]>("plus_year");

  useEffect(() => {
    const nativeStore = isNativeStore();
    setNative(nativeStore);
    if (!nativeStore) return;
    void import("@/lib/billing/revenuecat").then(async (billingClient) => {
      const catalog = await billingClient.loadStoreCatalog();
      setConfigured(catalog.configured);
      setPrices((current) => ({ ...current, ...catalog.prices }));
      if (!catalog.configured) setNotice(NATIVE_BILLING_UNCONFIGURED);
    });
  }, []);

  async function checkout(kind: string) {
    if (native) {
      const productId = productIdForCheckout(kind);
      if (!productId) return;
      const result = await purchaseNative(productId);
      if (result.cancelled) return;
      setNotice(result.message);
      if (result.ok) {
        await onChanged();
        onClose();
      }
      return;
    }
    const data = await api<{ url?: string; preview?: boolean; billing?: BillingState }>("/api/billing/checkout", {
      method: "POST",
      body: JSON.stringify({ kind }),
    });
    if (data.url) {
      window.location.href = data.url;
      return;
    }
    await onChanged();
    onClose();
  }

  async function restore() {
    if (native) {
      const result = await restorePurchases();
      if (result.cancelled) return;
      setNotice(result.message);
      if (result.ok) await onChanged();
      return;
    }
    await api("/api/billing/restore", { method: "POST", body: "{}" });
    await onChanged();
    setNotice("Purchases on this account are up to date.");
  }

  const choice = OPTIONS.find((option) => option.kind === selected) ?? OPTIONS[1];

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="sheet plus-hero">
        <div className="sheet-head"><h2 className="serif">Bookdrift+</h2><button className="chip" onClick={onClose}>Close</button></div>
        <p>More rooms, every decor pack, and the reading extras.</p>
        <ul className="plus-benefits">
          {PLUS_BENEFITS.map((benefit) => <li key={benefit}>{benefit}</li>)}
        </ul>
        {!billing.plus && <p className="muted">Books stay unlimited on the free plan. Fandom packs can also be bought on their own for $2.99, and Bookdrift+ already includes them.</p>}
        <p className="muted">
          {native
            ? (configured ? "Billed by the App Store or Google Play." : NATIVE_BILLING_UNCONFIGURED)
            : billing.stripeConfigured
              ? "Secure checkout with Stripe."
              : "Sandbox checkout is on until payments are connected."}
        </p>
        <div className="plus-options" role="radiogroup" aria-label="Bookdrift+ plans">
          {OPTIONS.map((option) => (
            <button
              key={option.kind}
              type="button"
              role="radio"
              aria-checked={selected === option.kind}
              className={`plus-option ${selected === option.kind ? "on" : ""}`}
              onClick={() => setSelected(option.kind)}
            >
              <span className="plus-option-top">
                <strong className="serif">{option.name}</strong>
                {"badge" in option && option.badge ? <span className="plus-badge">{option.badge}</span> : null}
              </span>
              <span className="serif">{prices[option.productId] || FALLBACK_PRICES[option.productId]}</span>
              <span className="muted">{option.note}</span>
            </button>
          ))}
        </div>
        <button className="btn" style={{ width: "100%", marginTop: 12 }} onClick={() => checkout(choice.kind)}>{choice.action}</button>
        <button className="quiet-btn" style={{ marginTop: 12 }} onClick={restore}>Restore Purchases</button>
        {notice && <p className="muted">{notice}</p>}
        {billing.plus && <p className="muted" style={{ marginTop: 10 }}>{billing.plan === "lifetime" ? "Bookdrift+ Lifetime is active on this account." : "Bookdrift+ is active on this account."}</p>}
      </div>
    </>
  );
}
