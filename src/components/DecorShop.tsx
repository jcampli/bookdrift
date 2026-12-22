"use client";

import { DECOR_PACKS } from "@/lib/decor-packs";
import { TRINKETS } from "@/lib/rooms";
import { DecorThumb } from "./room-art";
import { api } from "./api";
import type { BillingState } from "./PlusModal";

export function DecorShop({
  billing,
  onClose,
  onChanged,
  onPlace,
}: {
  billing: BillingState;
  onClose: () => void;
  onChanged: () => Promise<void>;
  onPlace?: (itemId: string) => void;
}) {
  async function unlock(packId: string) {
    const data = await api<{ url?: string }>("/api/billing/checkout", { method: "POST", body: JSON.stringify({ kind: packId }) });
    if (data.url) {
      window.location.href = data.url;
      return;
    }
    await onChanged();
  }

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="sheet">
        <div className="sheet-head"><h2 className="serif">Decor Shop</h2><button className="chip" onClick={onClose}>Close</button></div>
        <p className="muted">Core shelf objects stay free. Holiday packs are $1.99, or included with Bookdrift+.</p>
        {billing.previewMode && <p className="muted">Preview Mode (Stripe not connected yet)</p>}
        {DECOR_PACKS.map((pack) => {
          const owned = billing.plus || billing.packs.includes(pack.id);
          return (
            <div key={pack.id} className="card" style={{ padding: 12, marginTop: 10 }}>
              <strong className="serif">{pack.name}</strong>
              <div className="muted">{pack.blurb}</div>
              <div className="decor-grid" style={{ marginTop: 8 }}>
                {pack.items.map((id) => (
                  <button key={id} className="decor-card" onClick={() => owned && onPlace?.(id)}>
                    <DecorThumb kind="trinket" id={id} />
                    <span>{TRINKETS.find((item) => item.id === id)?.name ?? id}</span>
                  </button>
                ))}
              </div>
              {owned ? <p className="muted">Unlocked{onPlace ? " · tap an object to place it" : ""}</p> : (
                <button className="btn" style={{ marginTop: 8 }} onClick={() => unlock(pack.id)}>
                  {billing.previewMode ? "Preview Mode (Stripe not connected yet)" : `Unlock ${pack.price}`}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
