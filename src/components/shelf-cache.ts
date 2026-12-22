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

export function readShelfCache(): ShelfPayload | null {
  return shelfCache;
}

export function writeShelfCache(data: ShelfPayload): void {
  shelfCache = data;
}

export function readAuthCache(): boolean {
  if (authed) return true;
  if (typeof window === "undefined") return false;
  return window.sessionStorage.getItem("bookdrift-authed") === "1";
}

export function writeAuthCache(value: boolean): void {
  authed = value;
  if (typeof window === "undefined") return;
  if (value) window.sessionStorage.setItem("bookdrift-authed", "1");
  else window.sessionStorage.removeItem("bookdrift-authed");
}
