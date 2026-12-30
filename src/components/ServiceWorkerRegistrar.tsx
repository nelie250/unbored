"use client";

import { useEffect } from "react";

import { serviceWorkerUrl } from "@/lib/sw";

/**
 * Registers `public/sw.js` in production only, after the page has finished
 * loading so it never competes with the first render. The build version in the
 * URL makes every deploy install a new worker, which caches the new pages.
 */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      return undefined;
    }
    if (!("serviceWorker" in navigator)) {
      return undefined;
    }

    function register() {
      navigator.serviceWorker
        .register(serviceWorkerUrl(process.env.SW_VERSION))
        .catch((error: unknown) => {
          console.error("Service worker registration failed", error);
        });
    }

    if (document.readyState === "complete") {
      register();
      return undefined;
    }

    window.addEventListener("load", register, { once: true });
    return () => {
      window.removeEventListener("load", register);
    };
  }, []);

  return null;
}
