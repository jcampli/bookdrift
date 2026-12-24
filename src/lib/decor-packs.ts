export const DECOR_PACKS = [
  {
    id: "pack_winter_holiday",
    name: "Winter & Christmas Cozy Pack",
    price: "$1.99",
    amount: 199,
    section: "seasonal",
    blurb: "Pine garland, snow globe, hearth wreath, cocoa, and a frosted mini spruce.",
    items: ["pine-garland", "glow-snowglobe", "hearth-wreath", "cocoa-mug", "twinkle-lights"],
  },
  {
    id: "pack_halloween",
    name: "Spooky Halloween Pack",
    price: "$1.99",
    amount: 199,
    section: "seasonal",
    blurb: "Velvet pumpkins, black tapers, raven bookends, harvest moon, cobweb lantern.",
    items: ["velvet-pumpkins", "black-tapers", "raven-bookends", "harvest-moon", "cobweb-lantern"],
  },
  {
    id: "pack_autumn",
    name: "Autumn Harvest Pack",
    price: "$1.99",
    amount: 199,
    section: "seasonal",
    blurb: "Maple garland, spiced cider, knit throw, and a golden acorn lamp.",
    items: ["maple-garland", "cider-mug", "knit-throw", "acorn-lamp"],
  },
  {
    id: "pack_spring",
    name: "Spring Bloom Pack",
    price: "$1.99",
    amount: 199,
    section: "seasonal",
    blurb: "Cherry blossom branch, pastel vase, garden window, botanical press.",
    items: ["blossom-branch", "pastel-vase", "garden-window", "botanical-press"],
  },
  {
    id: "pack_iron_wolf",
    name: "Iron Wolf",
    price: "$2.99",
    amount: 299,
    section: "fantasy",
    blurb: "Crimson Mars sky, a sovereign rug, house standards print, and iron-and-gold shelf relics.",
    items: [
      "crimson-mars-sky", "crimson-gold-rug", "iron-wolf-banner", "iron-wolf-bust",
      "gold-blade-bookends", "gilded-laurel", "mars-amber-lantern",
      "curved-slingblade", "howling-wolf-emblem", "martian-house-crests", "art-house-standards",
    ],
  },
  {
    id: "pack_starlit_court",
    name: "Starlit Court",
    price: "$2.99",
    amount: 299,
    section: "fantasy",
    blurb: "Starfall mountain night, velvet star rug, gilded relics, shadow dagger, and court treasures.",
    items: [
      "starfall-mountain", "midnight-star-rug", "three-stars-peak", "silver-crescent-crown",
      "thorny-rose-vine", "starlight-orbs", "celestial-astrolabe",
      "gilded-relic-harp", "gilded-court-mask", "gilded-relic-crown", "starlight-cauldron",
      "starstone-shadow-dagger", "painted-drawer-chest", "cloaked-tea-reader",
      "art-starlit-wings", "art-starlight-peak-crest", "art-shadow-carver",
      "obsidian-bat-wings",
    ],
  },
  {
    id: "pack_storm_scales",
    name: "Storm & Scales",
    price: "$2.99",
    amount: 299,
    section: "fantasy",
    blurb: "Lightning cliffside storm, an obsidian crest rug, a wings emblem, and rider relics.",
    items: ["lightning-cliffside", "obsidian-gold-rug", "storm-wings-crest", "twin-dragon-bookends", "riders-steel-dagger", "charred-battle-codex", "stormglass-lantern"],
  },
] as const;

export type PackId = (typeof DECOR_PACKS)[number]["id"];
export type PackSection = (typeof DECOR_PACKS)[number]["section"];

export function packIdForItem(itemId: string): PackId | "" {
  const pack = DECOR_PACKS.find((entry) => (entry.items as readonly string[]).includes(itemId));
  return pack?.id ?? "";
}

export function packOwnsItem(packIds: readonly string[], itemId: string): boolean {
  const packId = packIdForItem(itemId);
  return !packId || packIds.includes(packId);
}
