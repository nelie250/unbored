// @vitest-environment node
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { beforeEach, describe, expect, it } from "vitest";

import {
  APP_SHELL_URLS,
  cacheNameForVersion,
  serviceWorkerUrl,
} from "@/lib/sw";

/** Runs the real `public/sw.js` against a small fake browser. */
const SCRIPT = readFileSync("public/sw.js", "utf8");
const ORIGIN = "https://unbored.example";

type CacheStore = Map<string, Response>;
type Listener = (event: unknown) => void;

let stores: Map<string, CacheStore>;
let fetchPath: (path: string) => Response;

const caches = {
  open: async (name: string) => {
    const store: CacheStore = stores.get(name) ?? new Map();
    stores.set(name, store);
    const keyOf = (request: string | { url: string }) =>
      typeof request === "string" ? request : request.url;
    return {
      put: async (request: string | { url: string }, response: Response) => {
        store.set(keyOf(request), response);
      },
      match: async (request: string | { url: string }) =>
        store.get(keyOf(request))?.clone(),
    };
  },
  keys: async () => [...stores.keys()],
  delete: async (name: string) => stores.delete(name),
};

/** A site whose pages and script file names carry the build name. */
function serveBuild(build: string): void {
  fetchPath = (path) => {
    if (path.endsWith(".css")) {
      return new Response("src:url(/_next/static/media/font.woff2)");
    }
    if (path.startsWith("/_next/") || path.includes("icon")) {
      return new Response("asset");
    }
    return new Response(
      `${build} ${path} "/_next/static/${build}.js" "/_next/static/a.css"`,
    );
  };
}

function startWorker(version: string) {
  const listeners = new Map<string, Listener>();
  const self = {
    location: new URL(serviceWorkerUrl(version), ORIGIN),
    addEventListener: (type: string, listener: Listener) =>
      listeners.set(type, listener),
    skipWaiting: async () => undefined,
    clients: { claim: async () => undefined },
  };
  runInNewContext(SCRIPT, {
    self,
    caches,
    URL,
    Response,
    fetch: async (request: string | { url: string }) =>
      fetchPath(
        new URL(typeof request === "string" ? request : request.url).pathname,
      ),
  });

  async function lifecycle(type: "install" | "activate"): Promise<void> {
    let work: Promise<unknown> = Promise.resolve();
    listeners.get(type)?.({
      waitUntil: (promise: Promise<unknown>) => {
        work = promise;
      },
    });
    await work;
  }

  return {
    install: () => lifecycle("install"),
    activate: () => lifecycle("activate"),
    open: async (path: string): Promise<string> => {
      let response: Promise<Response> | undefined;
      listeners.get("fetch")?.({
        request: { url: ORIGIN + path, method: "GET", mode: "navigate" },
        respondWith: (promise: Promise<Response>) => {
          response = promise;
        },
      });
      return (await response)?.text() ?? "";
    },
  };
}

function goOffline(): void {
  fetchPath = () => {
    throw new TypeError("Failed to fetch");
  };
}

describe("public/sw.js", () => {
  beforeEach(() => {
    stores = new Map();
    serveBuild("one");
  });

  it("caches every page with its scripts, styles and fonts", async () => {
    await startWorker("one").install();

    const cached = [...(stores.get(cacheNameForVersion("one"))?.keys() ?? [])];
    expect(cached).toEqual(
      expect.arrayContaining(
        [
          ...APP_SHELL_URLS,
          "/_next/static/one.js",
          "/_next/static/a.css",
          "/_next/static/media/font.woff2",
          "/icons/icon-192.png",
        ].map((path) => ORIGIN + path),
      ),
    );
  });

  it("opens cached pages offline, and the offline page for others", async () => {
    const worker = startWorker("one");
    await worker.install();
    goOffline();

    expect(await worker.open("/pick?mood=tired")).toContain("one /pick");
    expect(await worker.open("/never-seen")).toContain("one /offline");
  });

  it("refreshes every page after a deploy and drops the old cache", async () => {
    const first = startWorker("one");
    await first.install();
    await first.activate();
    stores.set("unbored-v1", new Map());
    stores.set("someone-else", new Map());

    serveBuild("two");
    const second = startWorker("two");
    await second.install();
    await second.activate();
    goOffline();

    for (const path of APP_SHELL_URLS) {
      expect(await second.open(path)).toContain(`two ${path}`);
    }
    expect([...stores.keys()].sort()).toEqual(["someone-else", "unbored-two"]);
  });

  it.each([
    ["the connection drops", () => goOffline()],
    [
      "a script fails to load",
      () => {
        const serve = fetchPath;
        fetchPath = (path) =>
          path.endsWith(".js")
            ? new Response("", { status: 503 })
            : serve(path);
      },
    ],
  ])("keeps the old version when %s during an update", async (_name, fail) => {
    const first = startWorker("one");
    await first.install();
    await first.activate();

    serveBuild("two");
    fail();
    await expect(startWorker("two").install()).rejects.toThrow();
    goOffline();

    expect(await first.open("/pick")).toContain("one /pick");
  });
});
