import { nativePlatform } from "./native";
import {
  CHECKOUT_KIND_TO_PRODUCT,
  IAP_PRODUCTS,
  productIdForCheckout,
  type IapProductId,
} from "./billing/products";

export { CHECKOUT_KIND_TO_PRODUCT, IAP_PRODUCTS, productIdForCheckout };
export type { IapProductId };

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
  cancelled?: boolean;
  restored?: boolean;
  message: string;
};

export async function purchaseNative(productId: IapProductId): Promise<NativePurchaseResult> {
  const { purchaseNativeProduct } = await import("./billing/revenuecat");
  return purchaseNativeProduct(productId);
}

export async function restorePurchases(): Promise<NativePurchaseResult> {
  if (!isNativeStore()) {
    return { ok: true, restored: true, message: "Purchases on the web stay with this account." };
  }
  const { restoreNativePurchases } = await import("./billing/revenuecat");
  return restoreNativePurchases();
}
