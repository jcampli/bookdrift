export const PLUS_ENTITLEMENT = "bookdrift_plus";

export const PRODUCT_ENTITLEMENT: Record<string, string> = {
  bookdrift_plus_monthly: PLUS_ENTITLEMENT,
  bookdrift_plus_annual: PLUS_ENTITLEMENT,
  bookdrift_plus_lifetime: PLUS_ENTITLEMENT,
};

export const IAP_PRODUCTS = {
  plusMonthly: "bookdrift_plus_monthly",
  plusAnnual: "bookdrift_plus_annual",
  plusLifetime: "bookdrift_plus_lifetime",
  decorWinter: "bookdrift_pack_winter",
  decorHalloween: "bookdrift_pack_halloween",
  decorAutumn: "bookdrift_pack_autumn",
  decorSpring: "bookdrift_pack_spring",
  decorIronWolf: "bookdrift_pack_iron_wolf",
  decorStarlitCourt: "bookdrift_pack_starlit_court",
  decorStormScales: "bookdrift_pack_storm_scales",
  decorEmberStag: "bookdrift_pack_ember_stag",
  decorShireHearth: "bookdrift_pack_shire_hearth",
  decorCandlelitAcademy: "bookdrift_pack_candlelit_academy",
  decorSandsMoons: "bookdrift_pack_sands_moons",
  decorCrescentCity: "bookdrift_pack_crescent_city",
  decorGildedMasquerade: "bookdrift_pack_gilded_masquerade",
  decorDungeonLoot: "bookdrift_pack_dungeon_loot",
  decorWolfBuck: "bookdrift_pack_wolf_buck",
} as const;

export type IapProductId = (typeof IAP_PRODUCTS)[keyof typeof IAP_PRODUCTS];

export const ALL_IAP_PRODUCT_IDS: IapProductId[] = [
  IAP_PRODUCTS.plusMonthly,
  IAP_PRODUCTS.plusAnnual,
  IAP_PRODUCTS.plusLifetime,
  IAP_PRODUCTS.decorWinter,
  IAP_PRODUCTS.decorHalloween,
  IAP_PRODUCTS.decorAutumn,
  IAP_PRODUCTS.decorSpring,
  IAP_PRODUCTS.decorIronWolf,
  IAP_PRODUCTS.decorStarlitCourt,
  IAP_PRODUCTS.decorStormScales,
  IAP_PRODUCTS.decorEmberStag,
  IAP_PRODUCTS.decorShireHearth,
  IAP_PRODUCTS.decorCandlelitAcademy,
  IAP_PRODUCTS.decorSandsMoons,
  IAP_PRODUCTS.decorCrescentCity,
  IAP_PRODUCTS.decorGildedMasquerade,
  IAP_PRODUCTS.decorDungeonLoot,
  IAP_PRODUCTS.decorWolfBuck,
];

export const SUBSCRIPTION_PRODUCT_IDS = new Set<string>([
  IAP_PRODUCTS.plusMonthly,
  IAP_PRODUCTS.plusAnnual,
]);

export const LIFETIME_PRODUCT_IDS = new Set<string>([
  IAP_PRODUCTS.plusLifetime,
]);

export const CHECKOUT_KIND_TO_PRODUCT: Record<string, IapProductId> = {
  plus_month: IAP_PRODUCTS.plusMonthly,
  plus_year: IAP_PRODUCTS.plusAnnual,
  plus_lifetime: IAP_PRODUCTS.plusLifetime,
  pack_winter_holiday: IAP_PRODUCTS.decorWinter,
  pack_halloween: IAP_PRODUCTS.decorHalloween,
  pack_autumn: IAP_PRODUCTS.decorAutumn,
  pack_spring: IAP_PRODUCTS.decorSpring,
  pack_iron_wolf: IAP_PRODUCTS.decorIronWolf,
  pack_starlit_court: IAP_PRODUCTS.decorStarlitCourt,
  pack_storm_scales: IAP_PRODUCTS.decorStormScales,
  pack_ember_stag: IAP_PRODUCTS.decorEmberStag,
  pack_shire_hearth: IAP_PRODUCTS.decorShireHearth,
  pack_candlelit_academy: IAP_PRODUCTS.decorCandlelitAcademy,
  pack_sands_moons: IAP_PRODUCTS.decorSandsMoons,
  pack_crescent_city: IAP_PRODUCTS.decorCrescentCity,
  pack_gilded_masquerade: IAP_PRODUCTS.decorGildedMasquerade,
  pack_dungeon_loot: IAP_PRODUCTS.decorDungeonLoot,
  pack_wolf_buck: IAP_PRODUCTS.decorWolfBuck,
};

export const PRODUCT_TO_PACK: Record<string, string> = {
  [IAP_PRODUCTS.decorWinter]: "pack_winter_holiday",
  [IAP_PRODUCTS.decorHalloween]: "pack_halloween",
  [IAP_PRODUCTS.decorAutumn]: "pack_autumn",
  [IAP_PRODUCTS.decorSpring]: "pack_spring",
  [IAP_PRODUCTS.decorIronWolf]: "pack_iron_wolf",
  [IAP_PRODUCTS.decorStarlitCourt]: "pack_starlit_court",
  [IAP_PRODUCTS.decorStormScales]: "pack_storm_scales",
  [IAP_PRODUCTS.decorEmberStag]: "pack_ember_stag",
  [IAP_PRODUCTS.decorShireHearth]: "pack_shire_hearth",
  [IAP_PRODUCTS.decorCandlelitAcademy]: "pack_candlelit_academy",
  [IAP_PRODUCTS.decorSandsMoons]: "pack_sands_moons",
  [IAP_PRODUCTS.decorCrescentCity]: "pack_crescent_city",
  [IAP_PRODUCTS.decorGildedMasquerade]: "pack_gilded_masquerade",
  [IAP_PRODUCTS.decorDungeonLoot]: "pack_dungeon_loot",
  [IAP_PRODUCTS.decorWolfBuck]: "pack_wolf_buck",
  decor_pack_winter: "pack_winter_holiday",
  decor_pack_halloween: "pack_halloween",
  decor_pack_autumn: "pack_autumn",
  decor_pack_spring: "pack_spring",
  decor_pack_iron_wolf: "pack_iron_wolf",
  decor_pack_starlit_court: "pack_starlit_court",
  decor_pack_storm_scales: "pack_storm_scales",
  decor_pack_ember_stag: "pack_ember_stag",
  decor_pack_shire_hearth: "pack_shire_hearth",
  decor_pack_candlelit_academy: "pack_candlelit_academy",
  decor_pack_sands_moons: "pack_sands_moons",
  decor_pack_crescent_city: "pack_crescent_city",
  decor_pack_gilded_masquerade: "pack_gilded_masquerade",
  decor_pack_dungeon_loot: "pack_dungeon_loot",
  decor_pack_wolf_buck: "pack_wolf_buck",
};

export const FALLBACK_PRICES: Record<IapProductId, string> = {
  bookdrift_plus_monthly: "$3.99/mo",
  bookdrift_plus_annual: "$34.99/yr",
  bookdrift_plus_lifetime: "$89.99",
  bookdrift_pack_winter: "$1.99",
  bookdrift_pack_halloween: "$1.99",
  bookdrift_pack_autumn: "$1.99",
  bookdrift_pack_spring: "$1.99",
  bookdrift_pack_iron_wolf: "$2.99",
  bookdrift_pack_starlit_court: "$2.99",
  bookdrift_pack_storm_scales: "$2.99",
  bookdrift_pack_ember_stag: "$2.99",
  bookdrift_pack_shire_hearth: "$2.99",
  bookdrift_pack_candlelit_academy: "$2.99",
  bookdrift_pack_sands_moons: "$2.99",
  bookdrift_pack_crescent_city: "$2.99",
  bookdrift_pack_gilded_masquerade: "$2.99",
  bookdrift_pack_dungeon_loot: "$2.99",
  bookdrift_pack_wolf_buck: "$2.99",
};

export const NATIVE_BILLING_UNCONFIGURED = "In-app purchases are being configured for this build";

export function normalizeProductId(productId: string | null | undefined): string {
  return (productId ?? "").trim().split(":")[0] ?? "";
}

export function isLifetimeProduct(productId: string | null | undefined): boolean {
  return LIFETIME_PRODUCT_IDS.has(normalizeProductId(productId));
}

export function isPlusProduct(productId: string | null | undefined): boolean {
  const id = normalizeProductId(productId);
  return SUBSCRIPTION_PRODUCT_IDS.has(id) || LIFETIME_PRODUCT_IDS.has(id);
}

export function packIdForProduct(productId: string | null | undefined): string | null {
  return PRODUCT_TO_PACK[normalizeProductId(productId)] ?? null;
}

export function productIdForCheckout(kind: string): IapProductId | null {
  return CHECKOUT_KIND_TO_PRODUCT[kind] ?? null;
}
