/* global self, caches, fetch, Response, URL, Set */

const CACHE_PREFIX = "unbored-";
// Each build registers "/sw.js?v=<build>", so every deploy gets its own cache.
const CACHE_VERSION =
  new URL(self.location.href).searchParams.get("v") || "dev";
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;
const OFFLINE_URL = "/offline";
const APP_SHELL_URLS = [
  "/",
  "/pick",
  "/saved",
  "/history",
  "/unwind",
  "/daily",
  "/play",
  "/play/memory-match",
  "/play/tile-slide",
  "/play/word-scramble",
  "/play/mini-sudoku",
  "/play/goodnight-windows",
  "/play/pixel-picture",
  "/settings",
  OFFLINE_URL,
];
const ICON_URLS = [
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable.png",
  "/apple-icon",
  "/favicon.ico",
];

const CACHE_FIRST_PREFIXES = ["/_next/static/", "/icons/"];
const CACHE_FIRST_PATHS = new Set([
  "/favicon.ico",
  "/icon",
  "/apple-icon",
  "/apple-touch-icon.png",
]);
const IGNORED_PATHS = new Set(["/sw.js"]);

// Keep these rules in step with `src/lib/sw.ts` (covered by unit tests).
function cachingStrategyForUrl(rawUrl, method) {
  if (method.toUpperCase() !== "GET") {
    return "ignore";
  }

  const url = new URL(rawUrl, self.location.origin);
  if (url.origin !== self.location.origin) {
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

function toUrl(path) {
  return new URL(path, self.location.origin).href;
}

function extractStaticAssetUrls(text) {
  return text.match(/\/_next\/static\/[A-Za-z0-9_./~%-]+/g) || [];
}

// A dropped connection or server error fails the install, so the previous
// worker and its complete cache stay in use until the next visit.
async function fetchAsset(assetUrl) {
  const response = await fetch(assetUrl);
  if (response.status >= 500) {
    throw new Error(`Failed to pre-cache ${assetUrl}`);
  }
  return response;
}

async function cacheAsset(cache, assetUrl, cssTexts) {
  const response = await fetchAsset(assetUrl);
  if (!response.ok) {
    return;
  }
  if (/\.css(?:\?|$)/.test(assetUrl)) {
    cssTexts.push(await response.clone().text());
  }
  await cache.put(assetUrl, response);
}

async function precacheAppShell() {
  const cache = await caches.open(CACHE_NAME);

  const htmlPages = await Promise.all(
    APP_SHELL_URLS.map(async (path) => {
      const url = toUrl(path);
      const response = await fetch(url, { cache: "reload" });
      if (!response.ok) {
        throw new Error(`Failed to pre-cache ${path}`);
      }
      await cache.put(url, response.clone());
      return response.text();
    }),
  );

  await Promise.allSettled(
    ICON_URLS.map(async (path) => {
      const url = toUrl(path);
      const response = await fetch(url, { cache: "reload" });
      if (response.ok) {
        await cache.put(url, response);
      }
    }),
  );

  const assetUrls = new Set();
  for (const html of htmlPages) {
    for (const assetPath of extractStaticAssetUrls(html)) {
      assetUrls.add(toUrl(assetPath));
    }
  }

  const cssTexts = [];
  await Promise.all(
    [...assetUrls].map((assetUrl) => cacheAsset(cache, assetUrl, cssTexts)),
  );

  const mediaUrls = new Set();
  for (const css of cssTexts) {
    for (const mediaPath of extractStaticAssetUrls(css)) {
      mediaUrls.add(toUrl(mediaPath));
    }
  }
  await Promise.all(
    [...mediaUrls]
      .filter((mediaUrl) => !assetUrls.has(mediaUrl))
      .map(async (mediaUrl) => {
        const response = await fetchAsset(mediaUrl);
        if (response.ok) {
          await cache.put(mediaUrl, response);
        }
      }),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    precacheAppShell().then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter(
              (name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME,
            )
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) {
    return cached;
  }

  try {
    const response = await fetch(request);
    if (response.ok && response.status === 200) {
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response("", { status: 504, statusText: "Offline" });
  }
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  let networkResponse;

  try {
    networkResponse = await fetch(request);
    if (networkResponse.ok && networkResponse.status === 200) {
      await cache.put(request, networkResponse.clone());
    }
    if (networkResponse.ok || networkResponse.status < 500) {
      return networkResponse;
    }
  } catch {
    networkResponse = undefined;
  }

  const exact = await cache.match(request);
  if (exact) {
    return exact;
  }

  if (request.mode === "navigate") {
    const pathname = new URL(request.url).pathname;
    const normalizedPath = pathname.replace(/\/+$/, "") || "/";
    const shell = await cache.match(toUrl(normalizedPath));
    if (shell) {
      return shell;
    }
    const offline = await cache.match(toUrl(OFFLINE_URL));
    if (offline) {
      return offline;
    }
  }

  if (networkResponse) {
    return networkResponse;
  }

  return new Response("You are offline.", {
    status: 503,
    statusText: "Offline",
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const strategy = cachingStrategyForUrl(request.url, request.method);
  if (strategy === "ignore") {
    return;
  }
  if (strategy === "cache-first") {
    event.respondWith(cacheFirst(request));
    return;
  }
  event.respondWith(networkFirst(request));
});
