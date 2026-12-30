import type { BookView } from "@/lib/library";
import type { RoomView } from "@/lib/shelves";

export type ShelfPayload = {
  rooms: RoomView[];
  books: BookView[];
  trinkets: { id: string; name: string; unlocked: boolean; unlock?: string; core: boolean }[];
  billing: unknown;
};

let shelfCache: ShelfPayload | null = null;
let authed = false;

const SHELF_CACHE_KEY = "bookdrift-shelf";

export function readShelfCache(): ShelfPayload | null {
  if (shelfCache) return shelfCache;
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SHELF_CACHE_KEY);
    if (!raw) return null;
    shelfCache = JSON.parse(raw) as ShelfPayload;
    return shelfCache;
  } catch {
    return null;
  }
}

export function writeShelfCache(data: ShelfPayload): void {
  shelfCache = data;
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(SHELF_CACHE_KEY, JSON.stringify(data));
  } catch {
    // Large cover data URLs can exceed the session quota; the in-memory cache still helps this visit.
  }
}

export function readAuthCache(): boolean {
  if (authed) return true;
  if (typeof window === "undefined") return false;
  return window.sessionStorage.getItem("bookdrift-authed") === "1";
}

export async function invalidateShelfDataCache(): Promise<void> {
  if (typeof navigator !== "undefined" && navigator.serviceWorker?.controller) {
    navigator.serviceWorker.controller.postMessage("clear-shelf-data");
  }
  if (typeof caches === "undefined") return;
  try {
    await caches.delete("bookdrift-data-v1");
    const shell = await caches.open("bookdrift-shell-v13");
    await shell.delete("/");
  } catch {
    // Cache storage can be unavailable in private mode.
  }
}

export function clearShelfCache(): void {
  shelfCache = null;
  authed = false;
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(SHELF_CACHE_KEY);
    window.sessionStorage.removeItem("bookdrift-authed");
  } catch {
    // Storage can be unavailable in private mode.
  }
  void invalidateShelfDataCache();
}

export function writeAuthCache(value: boolean): void {
  authed = value;
  if (typeof window === "undefined") return;
  if (value) window.sessionStorage.setItem("bookdrift-authed", "1");
  else window.sessionStorage.removeItem("bookdrift-authed");
}
