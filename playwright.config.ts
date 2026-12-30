import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

/**
 * Runs against the production build, because the service worker is only
 * registered there.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  // Six browsers starting together can take over 5 seconds, the default limit,
  // for their first page change. Checks still pass as soon as they can.
  expect: { timeout: 15_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Tracing records every test, even ones that pass. On Windows, Defender
    // scans each file it writes, which starved the browsers until the first
    // tests timed out. To debug one test locally, add "-- --trace on".
    trace: process.env.CI ? "retain-on-failure" : "off",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    {
      name: "mobile",
      use: {
        ...devices["Pixel 7"],
        viewport: { width: 360, height: 740 },
      },
    },
  ],
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
