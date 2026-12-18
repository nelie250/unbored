"use client";

import { useEffect } from "react";

/**
 * Registers `public/sw.js` in production only, after the page has finished
 * loading so it never competes with the first render.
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
      navigator.serviceWorker.register("/sw.js").catch((error: unknown) => {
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
