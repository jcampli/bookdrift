export type FocusActivityPayload = {
  title: string;
  author: string;
  itemId: string;
  endsAt: number;
  remainingSeconds: number;
  paused: boolean;
};

type FocusPlugin = {
  start(options: FocusActivityPayload): Promise<{ supported: boolean }>;
  update(options: FocusActivityPayload): Promise<void>;
  end(): Promise<void>;
};

async function plugin(): Promise<FocusPlugin | null> {
  try {
    const { Capacitor, registerPlugin } = await import("@capacitor/core");
    if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "ios") return null;
    return registerPlugin<FocusPlugin>("FocusSession");
  } catch {
    return null;
  }
}

export async function startFocusActivity(payload: FocusActivityPayload): Promise<boolean> {
  const native = await plugin();
  if (!native) return false;
  try {
    const result = await native.start(payload);
    return Boolean(result?.supported);
  } catch {
    return false;
  }
}

export async function updateFocusActivity(payload: FocusActivityPayload): Promise<void> {
  const native = await plugin();
  if (!native) return;
  try {
    await native.update(payload);
  } catch {
    // Live Activities and ongoing notifications are optional.
  }
}

export async function endFocusActivity(): Promise<void> {
  const native = await plugin();
  if (!native) return;
  try {
    await native.end();
  } catch {
    // Ignore unsupported shells.
  }
}
