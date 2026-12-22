export type HapticKind = "light" | "medium" | "success";

type CapacitorBridge = {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
};

function capacitorBridge(): CapacitorBridge | null {
  if (typeof window === "undefined") return null;
  return (window as Window & { Capacitor?: CapacitorBridge }).Capacitor ?? null;
}

export function isNativeShell(): boolean {
  return Boolean(capacitorBridge()?.isNativePlatform?.());
}

export function nativePlatform(): "web" | "ios" | "android" {
  const bridge = capacitorBridge();
  if (!bridge?.isNativePlatform?.()) return "web";
  const platform = bridge.getPlatform?.();
  if (platform === "ios" || platform === "android") return platform;
  return "web";
}

function webVibrate(kind: HapticKind): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  navigator.vibrate(kind === "success" ? [12, 28, 12] : kind === "medium" ? 16 : 10);
}

export async function haptic(kind: HapticKind = "light"): Promise<void> {
  try {
    const { Capacitor } = await import("@capacitor/core");
    if (Capacitor.isNativePlatform()) {
      const { Haptics, ImpactStyle, NotificationType } = await import("@capacitor/haptics");
      if (kind === "success") {
        await Haptics.notification({ type: NotificationType.Success });
      } else {
        await Haptics.impact({ style: kind === "medium" ? ImpactStyle.Medium : ImpactStyle.Light });
      }
      return;
    }
  } catch {
    // Native plugins are optional in the web and Docker builds.
  }
  webVibrate(kind);
}
