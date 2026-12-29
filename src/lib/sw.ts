/** Versioned cache name shared by the service worker and its tests. */
export const CACHE_PREFIX = "unbored-";
export const CACHE_NAME = `${CACHE_PREFIX}v1`;

/** App shell pages pre-cached while the service worker installs. */
export const APP_SHELL_URLS = [
  "/",
  "/pick",
  "/saved",
  "/history",
  "/unwind",
  "/offline",
] as const;

export const OFFLINE_URL = "/offline";

export type CachingStrategy = "cache-first" | "network-first" | "ignore";

const CACHE_FIRST_PREFIXES = ["/_next/static/", "/icons/"] as const;
const CACHE_FIRST_PATHS = new Set([
  "/favicon.ico",
  "/icon",
  "/apple-icon",
  "/apple-touch-icon.png",
]);
const IGNORED_PATHS = new Set(["/sw.js"]);

/**
 * Decides how the service worker should handle a request.
 * `public/sw.js` mirrors these rules so it can stay a standalone script.
 */
export function cachingStrategyForUrl(
  rawUrl: string,
  origin: string,
  method = "GET",
): CachingStrategy {
  if (method.toUpperCase() !== "GET") {
    return "ignore";
  }

  let url: URL;
  let originUrl: URL;
  try {
    url = new URL(rawUrl, origin);
    originUrl = new URL(origin);
  } catch {
    return "ignore";
  }

  if (url.origin !== originUrl.origin) {
    return "ignore";
  }
  if (IGNORED_PATHS.has(url.pathname)) {
    return "ignore";
  }
  if (
    CACHE_FIRST_PREFIXES.some((prefix) => url.pathname.startsWith(prefix)) ||
    CACHE_FIRST_PATHS.has(url.pathname)
  ) {
    return "cache-first";
  }
  return "network-first";
}

/** True for old Unbored caches that should be removed during activation. */
export function isOutdatedCache(
  cacheName: string,
  currentCacheName = CACHE_NAME,
): boolean {
  return cacheName.startsWith(CACHE_PREFIX) && cacheName !== currentCacheName;
}
