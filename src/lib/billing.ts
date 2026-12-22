import { nativePlatform } from "./native";

export const IAP_PRODUCTS = {
  plusMonthly: "bookdrift_plus_monthly",
  plusAnnual: "bookdrift_plus_annual",
  decorWinter: "decor_pack_winter",
  decorHalloween: "decor_pack_halloween",
  decorAutumn: "decor_pack_autumn",
  decorSpring: "decor_pack_spring",
} as const;

export type IapProductId = (typeof IAP_PRODUCTS)[keyof typeof IAP_PRODUCTS];

export const CHECKOUT_KIND_TO_PRODUCT: Record<string, IapProductId> = {
  plus_month: IAP_PRODUCTS.plusMonthly,
  plus_year: IAP_PRODUCTS.plusAnnual,
  pack_winter_holiday: IAP_PRODUCTS.decorWinter,
  pack_halloween: IAP_PRODUCTS.decorHalloween,
  pack_autumn: IAP_PRODUCTS.decorAutumn,
  pack_spring: IAP_PRODUCTS.decorSpring,
};

export type BillingPlatform = "web" | "ios" | "android";

export function billingPlatform(): BillingPlatform {
  return nativePlatform();
}

export function isNativeStore(): boolean {
  const platform = billingPlatform();
  return platform === "ios" || platform === "android";
}

export type NativePurchaseResult = {
  ok: boolean;
  restored?: boolean;
  message: string;
};

type NativeBillingAdapter = {
  purchase?: (productId: IapProductId) => Promise<NativePurchaseResult>;
  restore?: () => Promise<NativePurchaseResult>;
};

function nativeAdapter(): NativeBillingAdapter | null {
  if (typeof window === "undefined") return null;
  return (window as Window & { BookdriftBilling?: NativeBillingAdapter }).BookdriftBilling ?? null;
}

export async function purchaseNative(productId: IapProductId): Promise<NativePurchaseResult> {
  const adapter = nativeAdapter();
  if (adapter?.purchase) return adapter.purchase(productId);
  const store = billingPlatform() === "ios" ? "App Store" : "Google Play";
  return {
    ok: false,
    message: `${store} billing is not linked in this build yet. Purchases stay in the app store and never open a web checkout.`,
  };
}

export async function restorePurchases(): Promise<NativePurchaseResult> {
  if (!isNativeStore()) {
    return { ok: true, restored: true, message: "Purchases on the web stay with this account." };
  }
  const adapter = nativeAdapter();
  if (adapter?.restore) return adapter.restore();
  const store = billingPlatform() === "ios" ? "App Store" : "Google Play";
  return {
    ok: false,
    restored: false,
    message: `Restore Purchases will use ${store} once in-app billing is linked in this build.`,
  };
}

export function productIdForCheckout(kind: string): IapProductId | null {
  return CHECKOUT_KIND_TO_PRODUCT[kind] ?? null;
}
