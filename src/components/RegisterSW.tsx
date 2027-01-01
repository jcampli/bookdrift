"use client";

import { useEffect } from "react";

export function RegisterSW() {
  useEffect(() => {
    fetch("/api/health", { cache: "no-store" }).catch(() => undefined);
    if (!("serviceWorker" in navigator)) return;
    const hadController = Boolean(navigator.serviceWorker.controller);
    const onChange = () => {
      if (!hadController) return;
      try {
        if (window.sessionStorage.getItem("bookdrift-sw-reload") === "1") return;
        window.sessionStorage.setItem("bookdrift-sw-reload", "1");
      } catch {
        // Reload once even if session storage is unavailable.
      }
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", onChange);
    navigator.serviceWorker.register("/sw.js").then((registration) => registration.update()).catch(() => undefined);
    return () => navigator.serviceWorker.removeEventListener("controllerchange", onChange);
  }, []);
  return null;
}
