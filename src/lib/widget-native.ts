import type { BookView } from "./library";
import { widgetSnapshotFromBooks } from "./widget-snapshot";

type WidgetPlugin = {
  saveSnapshot(options: { snapshot: string; covers: { itemId: string; base64: string }[] }): Promise<void>;
};

async function plugin(): Promise<WidgetPlugin | null> {
  try {
    const { Capacitor, registerPlugin } = await import("@capacitor/core");
    if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "ios") return null;
    return registerPlugin<WidgetPlugin>("WidgetBridge");
  } catch {
    return null;
  }
}

async function coverBase64(url: string): Promise<string | null> {
  if (!url) return null;
  try {
    const proxied = url.startsWith("/") ? url : `/api/cover.webp?size=shelf&url=${encodeURIComponent(url)}`;
    let response = await fetch(proxied);
    if (!response.ok && !url.startsWith("/")) response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();
    const buffer = await blob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  } catch {
    return null;
  }
}

export async function publishWidgetSnapshot(books: BookView[]): Promise<void> {
  const native = await plugin();
  if (!native) return;
  const snapshot = widgetSnapshotFromBooks(books);
  const covers: { itemId: string; base64: string }[] = [];
  for (const book of snapshot.shelf) {
    const base64 = await coverBase64(book.coverUrl);
    if (base64) covers.push({ itemId: book.itemId, base64 });
  }
  try {
    await native.saveSnapshot({ snapshot: JSON.stringify(snapshot), covers });
  } catch {
    // The Home Screen widget is optional until the Xcode target is signed.
  }
}
