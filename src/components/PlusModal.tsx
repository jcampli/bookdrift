"use client";

import { useEffect, useState } from "react";
import { api } from "./api";
import { isNativeStore, productIdForCheckout, purchaseNative, restorePurchases } from "@/lib/billing";
import { FALLBACK_PRICES, IAP_PRODUCTS, NATIVE_BILLING_UNCONFIGURED } from "@/lib/billing/products";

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
};

export function PlusModal({ billing, onClose, onChanged }: { billing: BillingState; onClose: () => void; onChanged: () => Promise<void> }) {
  const [native, setNative] = useState(false);
  const [notice, setNotice] = useState("");
  const [configured, setConfigured] = useState(true);
  const [monthlyPrice, setMonthlyPrice] = useState(FALLBACK_PRICES[IAP_PRODUCTS.plusMonthly]);
  const [annualPrice, setAnnualPrice] = useState(FALLBACK_PRICES[IAP_PRODUCTS.plusAnnual]);

  useEffect(() => {
    const nativeStore = isNativeStore();
    setNative(nativeStore);
    if (!nativeStore) return;
    void import("@/lib/billing/revenuecat").then(async (billingClient) => {
      const catalog = await billingClient.loadStoreCatalog();
      setConfigured(catalog.configured);
      setMonthlyPrice(catalog.prices[IAP_PRODUCTS.plusMonthly] || FALLBACK_PRICES[IAP_PRODUCTS.plusMonthly]);
      setAnnualPrice(catalog.prices[IAP_PRODUCTS.plusAnnual] || FALLBACK_PRICES[IAP_PRODUCTS.plusAnnual]);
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

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="sheet plus-hero">
        <div className="sheet-head"><h2 className="serif">Bookdrift+</h2><button className="chip" onClick={onClose}>Close</button></div>
        <p>Unlimited books, unlimited rooms, and every seasonal decor pack.</p>
        <p className="muted">
          {native
            ? (configured ? "Subscriptions are billed by the App Store or Google Play." : NATIVE_BILLING_UNCONFIGURED)
            : billing.stripeConfigured
              ? "Secure checkout with Stripe."
              : "Sandbox checkout is on until payments are connected."}
        </p>
        <div className="card" style={{ padding: 12, marginTop: 10 }}>
          <strong className="serif">{monthlyPrice}</strong>
          <p className="muted">Keep the shelf growing.</p>
          <button className="btn" onClick={() => checkout("plus_month")}>Start monthly</button>
        </div>
        <div className="card" style={{ padding: 12, marginTop: 10 }}>
          <strong className="serif">{annualPrice}</strong>
          <p className="muted">Two months on the house.</p>
          <button className="btn" onClick={() => checkout("plus_year")}>Start yearly</button>
        </div>
        <button className="quiet-btn" style={{ marginTop: 12 }} onClick={restore}>Restore Purchases</button>
        {notice && <p className="muted">{notice}</p>}
        {billing.plus && <p className="muted" style={{ marginTop: 10 }}>Bookdrift+ is active on this account.</p>}
      </div>
    </>
  );
}
