"use client";

import { useEffect, useState } from "react";
import { DECOR_PACKS } from "@/lib/decor-packs";
import { isNativeStore, productIdForCheckout, purchaseNative } from "@/lib/billing";
import { FALLBACK_PRICES, NATIVE_BILLING_UNCONFIGURED } from "@/lib/billing/products";
import { ARTS, RUGS, TRINKETS, WINDOWS, WINDOW_SCENES } from "@/lib/rooms";
import { realisticCutout } from "@/lib/realistic";
import { DecorThumb } from "./room-art";
import { api } from "./api";
import type { BillingState } from "./PlusModal";

const PACK_PREVIEWS: Record<string, string[]> = {
  pack_winter_holiday: ["pine-garland", "glow-snowglobe", "hearth-wreath", "cocoa-mug", "twinkle-lights", "crystal-snow-lantern"],
  pack_halloween: ["velvet-pumpkins", "black-tapers", "raven-bookends", "cobweb-lantern"],
  pack_autumn: ["maple-garland", "cider-mug", "knit-throw", "acorn-lamp"],
  pack_spring: ["blossom-branch", "pastel-vase", "botanical-press"],
  pack_iron_wolf: [
    "iron-wolf-bust", "curved-slingblade", "howling-wolf-emblem",
    "martian-house-crests", "mars-amber-lantern", "art-house-standards",
  ],
  pack_starlit_court: [
    "gilded-relic-harp", "gilded-court-mask", "starlight-cauldron",
    "obsidian-bat-wings", "starstone-shadow-dagger", "cloaked-tea-reader",
  ],
  pack_ember_stag: [
    "glass-castle-horizon", "art-silver-stag-crest", "silver-stag-statue",
    "obsidian-wyvern", "flaming-gold-greatsword", "emerald-sovereign-amulet",
  ],
  pack_shire_hearth: [
    "round-green-cottage", "art-misty-hills-map", "golden-ring-velvet",
    "elven-leaf-brooch", "wizard-lantern-staff", "hearth-pipe-mug",
  ],
  pack_candlelit_academy: [
    "starry-great-hall", "art-enchanted-castle-towers", "snowy-owl-spellbooks",
    "floating-candle-trio", "glowing-potion-vials", "brass-spectacles-quill",
  ],
  pack_sands_moons: [
    "twin-moon-dunes", "art-desert-horizon-moons", "ivory-desert-blade",
    "luminous-spice-vial", "sand-beast-bookends", "brass-desert-compass",
  ],
  pack_crescent_city: [
    "moonlit-neon-skyline", "art-eight-pointed-star", "eight-pointed-star-relic",
    "ivory-signal-horn", "obsidian-shadow-wolf", "neon-gold-glass-lantern",
  ],
  pack_gilded_masquerade: [
    "velvet-curtain-balcony", "art-midnight-carnival-lanterns", "crimson-rose-bell-jar",
    "brass-skeleton-keys", "gold-pocket-watch", "feathered-masquerade-mask",
  ],
  pack_dungeon_loot: [
    "neon-dungeon-portal", "art-neon-achievement", "crowned-show-cat",
    "glowing-loot-chest", "enchanted-iron-gauntlet", "goblin-brew-bomb",
  ],
  pack_wolf_buck: [
    "cliffside-sea-keep", "art-charging-buck-crest", "grey-wolf-companion",
    "poison-vials-dagger", "stone-dragon-relic", "jester-bells-crown",
  ],
};

function itemKind(id: string): "window" | "rug" | "art" | "trinket" {
  if (WINDOWS.some((item) => item.id === id)) return "window";
  if (RUGS.some((item) => item.id === id)) return "rug";
  if (ARTS.some((item) => item.id === id)) return "art";
  return "trinket";
}

function itemName(id: string): string {
  return WINDOWS.find((item) => item.id === id)?.name
    ?? RUGS.find((item) => item.id === id)?.name
    ?? ARTS.find((item) => item.id === id)?.name
    ?? TRINKETS.find((item) => item.id === id)?.name
    ?? id;
}

function PackItemThumb({ id }: { id: string }) {
  const scene = WINDOW_SCENES[id];
  if (scene) return <img src={scene} alt="" decoding="async" draggable={false} />;
  const cutout = realisticCutout(id);
  if (cutout) return <img src={cutout.src} alt="" decoding="async" draggable={false} />;
  return <DecorThumb kind={itemKind(id)} id={id} />;
}

function PackShowcase({ packId, items }: { packId: string; items: readonly string[] }) {
  const ids = PACK_PREVIEWS[packId] ?? [...items];
  return (
    <div className="pack-showcase" aria-hidden="true">
      <div className="pack-showcase-wall" />
      <div className="pack-showcase-shelf">
        {ids.map((id) => (
          <div key={id} className="pack-showcase-item">
            <PackItemThumb id={id} />
          </div>
        ))}
      </div>
      <div className="pack-showcase-plank" />
    </div>
  );
}

function PackCard({
  pack,
  billing,
  native,
  prices,
  onUnlock,
  onPlace,
  onPreview,
}: {
  pack: (typeof DECOR_PACKS)[number];
  billing: BillingState;
  native: boolean;
  prices: Record<string, string>;
  onUnlock: (packId: string) => void;
  onPlace?: (itemId: string) => void;
  onPreview?: (itemId: string) => void;
}) {
  const owned = billing.plus || billing.packs.includes(pack.id);
  const productId = productIdForCheckout(pack.id) ?? "";
  return (
    <div className={`pack-card ${pack.items.length > 8 ? "pack-card-expanded" : ""}`}>
      <PackShowcase packId={pack.id} items={pack.items} />
      <div className="pack-card-body">
        <div className="pack-card-title">
          <strong className="serif">{pack.name}</strong>
          <span className="pack-price">{pack.price}</span>
        </div>
        <div className="muted">{pack.blurb}</div>
        <div className="pack-chips">
          {pack.items.map((id) => (
            <button
              key={id}
              className={`pack-chip ${owned ? "" : "locked"}`}
              onClick={() => {
                if (owned) onPlace?.(id);
                else onPreview?.(id);
              }}
            >
              <PackItemThumb id={id} />
              <span>{itemName(id)}</span>
              <span className="pack-chip-state">{owned ? "Owned" : "Preview"}</span>
            </button>
          ))}
        </div>
        {owned ? <p className="muted">Unlocked{onPlace ? " · tap an object to place it" : ""}</p> : (
          <button className="btn" style={{ marginTop: 8 }} onClick={() => onUnlock(pack.id)}>
            Unlock {native ? (prices[productId] || FALLBACK_PRICES[productId as keyof typeof FALLBACK_PRICES] || pack.price) : pack.price}
          </button>
        )}
      </div>
    </div>
  );
}

export function DecorShop({
  billing,
  onClose,
  onChanged,
  onPlace,
  onPreview,
}: {
  billing: BillingState;
  onClose: () => void;
  onChanged: () => Promise<void>;
  onPlace?: (itemId: string) => void;
  onPreview?: (itemId: string) => void;
}) {
  const [native, setNative] = useState(false);
  const [notice, setNotice] = useState("");
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [previewId, setPreviewId] = useState("");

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

  const seasonal = DECOR_PACKS.filter((pack) => pack.section === "seasonal");
  const fantasy = DECOR_PACKS.filter((pack) => pack.section === "fantasy");

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="sheet">
        <div className="sheet-head"><h2 className="serif">Decor Shop</h2><button className="chip" onClick={onClose}>Close</button></div>
        <p className="muted">Core shelf objects stay free. Seasonal packs are $1.99. Fandom packs are $2.99 on their own, or included with Bookdrift+.</p>
        {native && <p className="muted">Packs are billed by the App Store or Google Play.</p>}
        {!native && !billing.stripeConfigured && <p className="muted">Sandbox checkout is on until payments are connected.</p>}
        {notice && <p className="muted">{notice}</p>}
        {previewId && (
          <div className="pack-preview-card">
            <PackItemThumb id={previewId} />
            <strong>{itemName(previewId)}</strong>
            <span className="muted">Preview only. Unlock the pack to place it in your room.</span>
          </div>
        )}
        <h3 className="pack-section">Seasonal Packs ($1.99)</h3>
        {seasonal.map((pack) => (
          <PackCard key={pack.id} pack={pack} billing={billing} native={native} prices={prices} onUnlock={unlock} onPlace={onPlace} onPreview={(id) => { setPreviewId(id); onPreview?.(id); }} />
        ))}
        <h3 className="pack-section">Fandom & Fantasy Packs ($2.99)</h3>
        {fantasy.map((pack) => (
          <PackCard key={pack.id} pack={pack} billing={billing} native={native} prices={prices} onUnlock={unlock} onPlace={onPlace} onPreview={(id) => { setPreviewId(id); onPreview?.(id); }} />
        ))}
      </div>
    </>
  );
}
