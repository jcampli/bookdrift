"use client";

import { useEffect, useState } from "react";
import { DECOR_PACKS } from "@/lib/decor-packs";
import { isNativeStore, productIdForCheckout, purchaseNative } from "@/lib/billing";
import { FALLBACK_PRICES, NATIVE_BILLING_UNCONFIGURED } from "@/lib/billing/products";
import { TRINKETS } from "@/lib/rooms";
import { realisticCutout } from "@/lib/realistic";
import { DecorThumb } from "./room-art";
import { api } from "./api";
import type { BillingState } from "./PlusModal";

const PACK_PREVIEWS: Record<string, string[]> = {
  pack_winter_holiday: ["pine-garland", "glow-snowglobe", "hearth-wreath", "cocoa-mug", "twinkle-lights", "crystal-snow-lantern"],
  pack_halloween: ["velvet-pumpkins", "black-tapers", "raven-bookends", "cobweb-lantern"],
  pack_autumn: ["maple-garland", "cider-mug", "knit-throw", "acorn-lamp"],
  pack_spring: ["blossom-branch", "pastel-vase", "botanical-press"],
};

function PackShowcase({ packId }: { packId: string }) {
  const ids = PACK_PREVIEWS[packId] ?? [];
  return (
    <div className="pack-showcase" aria-hidden="true">
      <div className="pack-showcase-wall" />
      <div className="pack-showcase-shelf">
        {ids.map((id) => {
          const cutout = realisticCutout(id);
          return (
            <div key={id} className="pack-showcase-item">
              {cutout ? <img src={cutout.src} alt="" decoding="async" draggable={false} /> : <DecorThumb kind="trinket" id={id} />}
            </div>
          );
        })}
      </div>
      <div className="pack-showcase-plank" />
    </div>
  );
}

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
  const [native, setNative] = useState(false);
  const [notice, setNotice] = useState("");
  const [prices, setPrices] = useState<Record<string, string>>({});

  useEffect(() => {
    const nativeStore = isNativeStore();
    setNative(nativeStore);
    if (!nativeStore) return;
    void import("@/lib/billing/revenuecat").then(async (billingClient) => {
      const catalog = await billingClient.loadStoreCatalog();
      setPrices(catalog.prices);
      if (!catalog.configured) setNotice(NATIVE_BILLING_UNCONFIGURED);
    });
  }, []);

  async function unlock(packId: string) {
    if (native) {
      const productId = productIdForCheckout(packId);
      if (!productId) return;
      const result = await purchaseNative(productId);
      if (result.cancelled) return;
      setNotice(result.message);
      if (result.ok) await onChanged();
      return;
    }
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
        {native && <p className="muted">Packs are billed by the App Store or Google Play.</p>}
        {!native && !billing.stripeConfigured && <p className="muted">Sandbox checkout is on until payments are connected.</p>}
        {notice && <p className="muted">{notice}</p>}
        {DECOR_PACKS.map((pack) => {
          const owned = billing.plus || billing.packs.includes(pack.id);
          return (
            <div key={pack.id} className="pack-card">
              <PackShowcase packId={pack.id} />
              <div className="pack-card-body">
                <strong className="serif">{pack.name}</strong>
                <div className="muted">{pack.blurb}</div>
                <div className="pack-chips">
                  {pack.items.map((id) => (
                    <button key={id} className="pack-chip" onClick={() => owned && onPlace?.(id)}>
                      <DecorThumb kind="trinket" id={id} />
                      <span>{TRINKETS.find((item) => item.id === id)?.name ?? id}</span>
                    </button>
                  ))}
                </div>
                {owned ? <p className="muted">Unlocked{onPlace ? " · tap an object to place it" : ""}</p> : (
                  <button className="btn" style={{ marginTop: 8 }} onClick={() => unlock(pack.id)}>
                    Unlock {native ? (prices[productIdForCheckout(pack.id) ?? ""] || FALLBACK_PRICES[(productIdForCheckout(pack.id) ?? "bookdrift_pack_winter")] || pack.price) : pack.price}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
