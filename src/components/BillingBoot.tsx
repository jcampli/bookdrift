"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { api } from "./api";

export function BillingBoot() {
  const pathname = usePathname();

  useEffect(() => {
    void (async () => {
      try {
        const { Capacitor } = await import("@capacitor/core");
        if (!Capacitor.isNativePlatform()) return;
        const billing = await import("@/lib/billing/revenuecat");
        await billing.configureRevenueCat();
        const data = await api<{ user: { id: string } | null }>("/api/auth/me");
        await billing.identifyRevenueCatUser(data.user?.id ?? null);
        if (data.user) {
          await api("/api/billing/sync", { method: "POST", body: "{}" }).catch(() => undefined);
        }
      } catch {
        // Native billing stays idle until the store shell and RevenueCat keys are present.
      }
    })();
  }, [pathname]);

  return null;
}
