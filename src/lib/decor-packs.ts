export const DECOR_PACKS = [
  {
    id: "pack_winter_holiday",
    name: "Winter & Christmas Cozy Pack",
    price: "$1.99",
    blurb: "Pine garland, snow globe, hearth wreath, cocoa, and a frosted mini spruce.",
    items: ["pine-garland", "glow-snowglobe", "hearth-wreath", "cocoa-mug", "twinkle-lights"],
  },
  {
    id: "pack_halloween",
    name: "Spooky Halloween Pack",
    price: "$1.99",
    blurb: "Velvet pumpkins, black tapers, raven bookends, harvest moon, cobweb lantern.",
    items: ["velvet-pumpkins", "black-tapers", "raven-bookends", "harvest-moon", "cobweb-lantern"],
  },
  {
    id: "pack_autumn",
    name: "Autumn Harvest Pack",
    price: "$1.99",
    blurb: "Maple garland, spiced cider, knit throw, and a golden acorn lamp.",
    items: ["maple-garland", "cider-mug", "knit-throw", "acorn-lamp"],
  },
  {
    id: "pack_spring",
    name: "Spring Bloom Pack",
    price: "$1.99",
    blurb: "Cherry blossom branch, pastel vase, garden window, botanical press.",
    items: ["blossom-branch", "pastel-vase", "garden-window", "botanical-press"],
  },
] as const;

export type PackId = (typeof DECOR_PACKS)[number]["id"];
