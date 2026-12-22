"use client";

import { useEffect, useState } from "react";
import { api } from "./api";
import { isNativeStore, productIdForCheckout, purchaseNative, restorePurchases } from "@/lib/billing";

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

  useEffect(() => {
    setNative(isNativeStore());
  }, []);

  async function checkout(kind: string) {
    if (native) {
      const productId = productIdForCheckout(kind);
      if (!productId) return;
      const result = await purchaseNative(productId);
      setNotice(result.message);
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
            ? "Subscriptions are billed by the App Store or Google Play."
            : billing.stripeConfigured
              ? "Secure checkout with Stripe."
              : "Sandbox checkout is on until payments are connected."}
        </p>
        <div className="card" style={{ padding: 12, marginTop: 10 }}>
          <strong className="serif">$3.99 / month</strong>
          <p className="muted">Keep the shelf growing.</p>
          <button className="btn" onClick={() => checkout("plus_month")}>Start monthly</button>
        </div>
        <div className="card" style={{ padding: 12, marginTop: 10 }}>
          <strong className="serif">$34.99 / year</strong>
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
