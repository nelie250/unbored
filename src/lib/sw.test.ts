import { describe, expect, it } from "vitest";

import {
  APP_SHELL_URLS,
  OFFLINE_URL,
  cacheNameForVersion,
  cachingStrategyForUrl,
  isOutdatedCache,
  serviceWorkerUrl,
} from "@/lib/sw";

const ORIGIN = "https://unbored.example";

describe("cachingStrategyForUrl", () => {
  it.each(["/", "/pick", "/pick?mood=tired", "/saved", "/history", "/offline"])(
    "uses network-first for the page %s",
    (url) => {
      expect(cachingStrategyForUrl(url, ORIGIN)).toBe("network-first");
    },
  );

  it.each([
    "/_next/static/chunks/app.js",
    "/_next/static/chunks/styles.css",
    "/_next/static/media/font.woff2",
    "/icons/icon-192.png",
    "/icons/icon-512.png",
    "/icons/icon-maskable.png",
    "/apple-icon?abc123",
    "/favicon.ico",
  ])("uses cache-first for the asset %s", (url) => {
    expect(cachingStrategyForUrl(url, ORIGIN)).toBe("cache-first");
  });

  it("resolves relative URLs against the origin", () => {
    expect(cachingStrategyForUrl("/saved", ORIGIN)).toBe("network-first");
    expect(cachingStrategyForUrl("/icons/icon-192.png", ORIGIN)).toBe(
      "cache-first",
    );
  });

  it("ignores cross-origin requests", () => {
    expect(
      cachingStrategyForUrl(
        "https://cdn.example.com/_next/static/a.js",
        ORIGIN,
      ),
    ).toBe("ignore");
    expect(
      cachingStrategyForUrl("https://fonts.example.com/font.woff2", ORIGIN),
    ).toBe("ignore");
  });

  it("ignores non-GET requests", () => {
    expect(cachingStrategyForUrl("/saved", ORIGIN, "POST")).toBe("ignore");
    expect(cachingStrategyForUrl("/icons/icon-192.png", ORIGIN, "PUT")).toBe(
      "ignore",
    );
  });

  it("ignores the service worker script itself", () => {
    expect(cachingStrategyForUrl("/sw.js", ORIGIN)).toBe("ignore");
  });

  it("ignores invalid URLs", () => {
    expect(cachingStrategyForUrl("http://[invalid", ORIGIN)).toBe("ignore");
  });
});

describe("service worker cache constants", () => {
  it("pre-caches every app shell page and the offline fallback", () => {
    expect(APP_SHELL_URLS).toEqual(
      expect.arrayContaining([
        "/",
        "/pick",
        "/saved",
        "/history",
        "/unwind",
        "/offline",
      ]),
    );
    expect(APP_SHELL_URLS).toContain(OFFLINE_URL);
  });

  it("gives every build its own worker address and cache", () => {
    expect(serviceWorkerUrl("abc")).toBe("/sw.js?v=abc");
    expect(serviceWorkerUrl("abc")).not.toBe(serviceWorkerUrl("def"));
    expect(cacheNameForVersion("abc")).toBe("unbored-abc");
  });

  it("detects outdated Unbored caches only", () => {
    expect(isOutdatedCache("unbored-v1", "unbored-v2")).toBe(true);
    expect(isOutdatedCache("unbored-v2", "unbored-v2")).toBe(false);
    expect(isOutdatedCache("some-other-cache", "unbored-v2")).toBe(false);
  });
});
