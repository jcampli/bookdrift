"use client";

import { api } from "./api";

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
  async function checkout(kind: string) {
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

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="sheet plus-hero">
        <div className="sheet-head"><h2 className="serif">Bookdrift+</h2><button className="chip" onClick={onClose}>Close</button></div>
        <p>Unlimited books, unlimited rooms, and every seasonal decor pack.</p>
        <p className="muted">{billing.previewMode ? "Preview Mode (Stripe not connected yet)" : "Secure checkout with Stripe."}</p>
        <div className="card" style={{ padding: 12, marginTop: 10 }}>
          <strong className="serif">$3.99 / month</strong>
          <p className="muted">Keep the shelf growing.</p>
          <button className="btn" onClick={() => checkout("plus_month")}>{billing.previewMode ? "Preview Mode (Stripe not connected yet)" : "Start monthly"}</button>
        </div>
        <div className="card" style={{ padding: 12, marginTop: 10 }}>
          <strong className="serif">$34.99 / year</strong>
          <p className="muted">Two months on the house.</p>
          <button className="btn" onClick={() => checkout("plus_year")}>{billing.previewMode ? "Preview Mode (Stripe not connected yet)" : "Start yearly"}</button>
        </div>
        {billing.plus && <p className="muted" style={{ marginTop: 10 }}>Bookdrift+ is active on this account.</p>}
      </div>
    </>
  );
}
