"use client";

import { useEffect } from "react";

export function RegisterSW() {
  useEffect(() => {
    fetch("/api/health", { cache: "no-store" }).catch(() => undefined);
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);
  return null;
}
