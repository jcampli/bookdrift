"use client";

import { useEffect } from "react";

export function NativeBoot() {
  useEffect(() => {
    void (async () => {
      try {
        const { Capacitor } = await import("@capacitor/core");
        if (!Capacitor.isNativePlatform()) return;
        document.documentElement.dataset.platform = Capacitor.getPlatform();
        const { StatusBar, Style } = await import("@capacitor/status-bar");
        await StatusBar.setStyle({ style: Style.Dark });
        if (Capacitor.getPlatform() === "android") {
          await StatusBar.setBackgroundColor({ color: "#faf7f2" });
        }
        const { SplashScreen } = await import("@capacitor/splash-screen");
        await SplashScreen.hide();
      } catch {
        // Native plugins are optional outside the store shells.
      }
    })();
  }, []);
  return null;
}
