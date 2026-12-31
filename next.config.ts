import type { NextConfig } from "next";

import packageJson from "./package.json";

// A new value for every build, kept in the environment so that every build
// worker sees the same one. It names the service worker's offline cache.
process.env.SW_VERSION ??= Date.now().toString(36);

const nextConfig: NextConfig = {
  env: {
    SW_VERSION: process.env.SW_VERSION,
    APP_VERSION: packageJson.version,
  },
  /* config options here */
  // Lets the dev server work at 127.0.0.1 as well as localhost.
  allowedDevOrigins: ["127.0.0.1"],
  // Only while developing: at the bottom left it covers Settings.
  devIndicators: { position: "bottom-right" },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
