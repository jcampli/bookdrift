"use client";

import { api } from "@/components/api";
import {
  ALL_IAP_PRODUCT_IDS,
  FALLBACK_PRICES,
  IAP_PRODUCTS,
  NATIVE_BILLING_UNCONFIGURED,
  PLUS_ENTITLEMENT,
  isLifetimeProduct,
  isPlusProduct,
  normalizeProductId,
  packIdForProduct,
  type IapProductId,
} from "./products";

export type NativePurchaseResult = {
  ok: boolean;
  cancelled?: boolean;
  restored?: boolean;
  message: string;
};

export type StoreCatalog = {
  configured: boolean;
  prices: Record<string, string>;
};

type RevenueCatModule = typeof import("@revenuecat/purchases-capacitor");
type CustomerInfo = import("@revenuecat/purchases-typescript-internal-esm").CustomerInfo;
type PurchasesPackage = import("@revenuecat/purchases-typescript-internal-esm").PurchasesPackage;
type PurchasesStoreProduct = import("@revenuecat/purchases-typescript-internal-esm").PurchasesStoreProduct;
type ProductCategory = import("@revenuecat/purchases-typescript-internal-esm").PRODUCT_CATEGORY;

let configurePromise: Promise<boolean> | null = null;
let identifiedUserId: string | null = null;

function publicKeyFor(platform: string): string {
  if (platform === "ios") return process.env.NEXT_PUBLIC_REVENUECAT_IOS_KEY?.trim() ?? "";
  if (platform === "android") return process.env.NEXT_PUBLIC_REVENUECAT_ANDROID_KEY?.trim() ?? "";
  return "";
}

export async function nativeStorePlatform(): Promise<"ios" | "android" | null> {
  try {
    const { Capacitor } = await import("@capacitor/core");
    if (!Capacitor.isNativePlatform()) return null;
    const platform = Capacitor.getPlatform();
    if (platform === "ios" || platform === "android") return platform;
    return null;
  } catch {
    return null;
  }
}

async function loadPurchases(): Promise<RevenueCatModule | null> {
  const platform = await nativeStorePlatform();
  if (!platform) return null;
  try {
    return await import("@revenuecat/purchases-capacitor");
  } catch {
    return null;
  }
}

export async function configureRevenueCat(): Promise<boolean> {
  if (!configurePromise) {
    configurePromise = (async () => {
      const platform = await nativeStorePlatform();
      if (!platform) return false;
      const apiKey = publicKeyFor(platform);
      if (!apiKey) return false;
      const sdk = await loadPurchases();
      if (!sdk) return false;
      await sdk.Purchases.configure({ apiKey });
      return true;
    })().catch(() => {
      configurePromise = null;
      return false;
    });
  }
  return configurePromise;
}

export async function identifyRevenueCatUser(userId: string | null): Promise<void> {
  const platform = await nativeStorePlatform();
  if (!platform) return;
  const ready = await configureRevenueCat();
  if (!ready) return;
  const sdk = await loadPurchases();
  if (!sdk) return;
  if (!userId) {
    if (identifiedUserId) {
      await sdk.Purchases.logOut().catch(() => undefined);
      identifiedUserId = null;
    }
    return;
  }
  if (identifiedUserId === userId) return;
  await sdk.Purchases.logIn({ appUserID: userId });
  identifiedUserId = userId;
}

export async function logOutRevenueCat(): Promise<void> {
  await identifyRevenueCatUser(null);
}

function purchaseError(error: unknown): NativePurchaseResult {
  const record = error && typeof error === "object" ? error as { code?: string; userCancelled?: boolean; message?: string } : {};
  if (record.userCancelled || record.code === "PURCHASE_CANCELLED_ERROR" || record.code === "1") {
    return { ok: false, cancelled: true, message: "" };
  }
  return { ok: false, message: record.message || "The store could not finish that purchase." };
}

function customerOwnsSomething(info: CustomerInfo): boolean {
  if (info.entitlements.active[PLUS_ENTITLEMENT]) return true;
  return info.allPurchasedProductIdentifiers.some((id) => Boolean(packIdForProduct(id) || isPlusProduct(id)));
}

async function syncServerEntitlements(): Promise<void> {
  await api("/api/billing/sync", { method: "POST", body: "{}" });
}

function findPackage(offerings: { current: { availablePackages: PurchasesPackage[] } | null; all: Record<string, { availablePackages: PurchasesPackage[] }> }, productId: string): PurchasesPackage | null {
  const packages = [
    ...(offerings.current?.availablePackages ?? []),
    ...Object.values(offerings.all).flatMap((offering) => offering.availablePackages),
  ];
  return packages.find((item) => normalizeProductId(item.product.identifier) === productId) ?? null;
}

async function loadProducts(sdk: RevenueCatModule): Promise<PurchasesStoreProduct[]> {
  const [subscriptions, packs] = await Promise.all([
    sdk.Purchases.getProducts({
      productIdentifiers: [IAP_PRODUCTS.plusMonthly, IAP_PRODUCTS.plusAnnual],
      type: "SUBSCRIPTION" as ProductCategory,
    }),
    sdk.Purchases.getProducts({
      productIdentifiers: [IAP_PRODUCTS.plusLifetime, IAP_PRODUCTS.decorWinter, IAP_PRODUCTS.decorHalloween, IAP_PRODUCTS.decorAutumn, IAP_PRODUCTS.decorSpring],
      type: "NON_SUBSCRIPTION" as ProductCategory,
    }),
  ]);
  return [...subscriptions.products, ...packs.products];
}

export async function loadStoreCatalog(): Promise<StoreCatalog> {
  const prices: Record<string, string> = { ...FALLBACK_PRICES };
  const platform = await nativeStorePlatform();
  if (!platform) return { configured: false, prices };
  const ready = await configureRevenueCat();
  if (!ready) return { configured: false, prices };
  const sdk = await loadPurchases();
  if (!sdk) return { configured: false, prices };
  try {
    const offerings = await sdk.Purchases.getOfferings();
    const packages = [
      ...(offerings.current?.availablePackages ?? []),
      ...Object.values(offerings.all).flatMap((offering) => offering.availablePackages),
    ];
    for (const item of packages) {
      const id = normalizeProductId(item.product.identifier);
      if (item.product.priceString) prices[id] = item.product.priceString;
    }
    const products = await loadProducts(sdk);
    for (const product of products) {
      const id = normalizeProductId(product.identifier);
      if (product.priceString) prices[id] = product.priceString;
    }
    return { configured: true, prices };
  } catch {
    return { configured: true, prices };
  }
}

export async function purchaseNativeProduct(productId: IapProductId): Promise<NativePurchaseResult> {
  const platform = await nativeStorePlatform();
  if (!platform) return { ok: false, message: "Store purchases are available in the iOS and Android apps." };
  const ready = await configureRevenueCat();
  if (!ready) return { ok: false, message: NATIVE_BILLING_UNCONFIGURED };
  const sdk = await loadPurchases();
  if (!sdk) return { ok: false, message: NATIVE_BILLING_UNCONFIGURED };
  try {
    const offerings = await sdk.Purchases.getOfferings();
    const selected = findPackage(offerings, productId);
    if (selected) {
      await sdk.Purchases.purchasePackage({ aPackage: selected });
    } else {
      const products = await loadProducts(sdk);
      const product = products.find((item) => normalizeProductId(item.identifier) === productId);
      if (!product) return { ok: false, message: "That product is not available in this store build yet." };
      await sdk.Purchases.purchaseStoreProduct({ product });
    }
    await syncServerEntitlements();
    return { ok: true, message: isLifetimeProduct(productId) ? "Bookdrift+ Lifetime is yours." : isPlusProduct(productId) ? "Bookdrift+ is active on this account." : "Decor pack unlocked." };
  } catch (error) {
    return purchaseError(error);
  }
}

export async function restoreNativePurchases(): Promise<NativePurchaseResult> {
  const platform = await nativeStorePlatform();
  if (!platform) return { ok: true, restored: true, message: "Purchases on the web stay with this account." };
  const ready = await configureRevenueCat();
  if (!ready) return { ok: false, restored: false, message: NATIVE_BILLING_UNCONFIGURED };
  const sdk = await loadPurchases();
  if (!sdk) return { ok: false, restored: false, message: NATIVE_BILLING_UNCONFIGURED };
  try {
    const { customerInfo } = await sdk.Purchases.restorePurchases();
    await syncServerEntitlements();
    if (!customerOwnsSomething(customerInfo)) {
      return { ok: true, restored: false, message: "No previous purchases were found for this store account." };
    }
    return { ok: true, restored: true, message: "Purchases restored." };
  } catch (error) {
    const result = purchaseError(error);
    return { ...result, restored: false, message: result.cancelled ? "" : (result.message || "Restore Purchases could not finish.") };
  }
}

export function fallbackPrice(productId: string): string {
  return FALLBACK_PRICES[productId as IapProductId] ?? "";
}

export { ALL_IAP_PRODUCT_IDS };
