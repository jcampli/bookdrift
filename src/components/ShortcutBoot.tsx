"use client";

import { useEffect } from "react";

function destination(action: string, book?: string, pages?: string): string | null {
  if (action === "focus") return "/reading?focus=1";
  if (action === "scan") return "/tbr?scan=1";
  if (action === "log") {
    const params = new URLSearchParams({ log: "1" });
    if (book) params.set("book", book);
    if (pages) params.set("pages", pages);
    return `/reading?${params.toString()}`;
  }
  return null;
}

export function ShortcutBoot() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shortcut = params.get("shortcut");
    if (shortcut) {
      const next = destination(shortcut, params.get("book") ?? undefined, params.get("pages") ?? undefined);
      if (next && `${window.location.pathname}${window.location.search}` !== next) window.location.replace(next);
      return;
    }
    void (async () => {
      try {
        const { Capacitor, registerPlugin } = await import("@capacitor/core");
        if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "ios") return;
        const bridge = registerPlugin<{ consume(): Promise<{ action?: string; book?: string; pages?: string }> }>("ShortcutBridge");
        const pending = await bridge.consume();
        const next = pending.action ? destination(pending.action, pending.book, pending.pages) : null;
        if (next) window.location.assign(next);
      } catch {
        // Shortcuts are optional outside the iPhone shell.
      }
    })();
  }, []);
  return null;
}
