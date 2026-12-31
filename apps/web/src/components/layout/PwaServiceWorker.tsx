"use client";

import { useEffect } from "react";

/**
 * Registers the BrainDrop Offline PWA Service Worker strictly in production builds
 * so local `next dev` HMR never gets stale-cached while production works offline.
 */
export function PwaServiceWorker() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    if (process.env.NODE_ENV !== "production") {
      // Ensure no stale service worker interferes with local development HMR
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => {
          for (const reg of registrations) {
            void reg.unregister();
          }
        })
        .catch(() => {});
      return;
    }

    const registerSw = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // Ignore service worker registration errors in restricted iframe/webview contexts
      });
    };

    if (document.readyState === "complete") {
      registerSw();
    } else {
      window.addEventListener("load", registerSw, { once: true });
    }
  }, []);

  return null;
}
