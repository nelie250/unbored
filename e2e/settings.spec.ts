import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";

const CANVAS = { light: "rgb(255, 244, 226)", dark: "rgb(14, 43, 34)" };

test("a chosen theme is there before the app starts, on every device", async ({
  page,
}) => {
  const canvas = () =>
    page.evaluate(
      () => getComputedStyle(document.documentElement).backgroundColor,
    );
  for (const [theme, colorScheme] of [
    ["dark", "light"],
    ["light", "dark"],
  ] as const) {
    await page.emulateMedia({ colorScheme });
    await page.goto("/settings");
    await page
      .getByRole("button", { name: theme === "dark" ? "Dark" : "Light" })
      .click();
    await expect.poll(canvas).toBe(CANVAS[theme]);

    // Without the app's own scripts, only the one in the page's head is left.
    await page.route("**/_next/static/**/*.js*", (route) => route.abort());
    for (const path of ["/", "/history", "/settings"]) {
      await page.goto(path);
      expect(await canvas(), path).toBe(CANVAS[theme]);
      expect(
        await page.evaluate(
          () => getComputedStyle(document.documentElement).colorScheme,
        ),
      ).toBe(theme);
    }
    await page.unroute("**/_next/static/**/*.js*");

    // React keeps it, and the browser's bar follows.
    await page.goto("/settings");
    await expect(
      page.locator(
        `meta[name=theme-color]:not([content="${theme === "dark" ? "#0e2b22" : "#fff4e2"}"])`,
      ),
    ).toHaveCount(0);
    expect(await canvas()).toBe(CANVAS[theme]);

    await page.getByRole("button", { name: "Auto" }).click();
    await expect.poll(canvas).toBe(CANVAS[colorScheme]);
  }
});

test("the app is light until another theme is chosen, also on a dark device", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("meta[name=theme-color]").first()).toBeAttached();
  await expect(
    page.locator('meta[name=theme-color]:not([content="#fff4e2"])'),
  ).toHaveCount(0);
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).backgroundColor,
    ),
  ).toBe(CANVAS.light);
  await page.goto("/settings");
  await expect(page.getByRole("button", { name: "Light" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("Settings is one press away, and fits a phone", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  if (isMobile) {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/history");
    await expect(
      page.getByRole("navigation", { name: "Main" }).getByRole("link"),
    ).toHaveCount(5);
  } else {
    await page.goto("/");
  }
  await page.getByRole("link", { name: "Settings" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Settings");
  if (isMobile) {
    const nav = await page.getByRole("navigation").boundingBox();
    for (const control of await page
      .getByRole("main")
      .locator("button, a")
      .all()) {
      const box = await control.boundingBox();
      expect(box!.y + box!.height).toBeLessThanOrEqual(nav!.y);
    }
  }
});

test("a backup brings everything back on another device", async ({
  page,
  browser,
  baseURL,
}) => {
  await page.goto("/play/goodnight-windows");
  await page.getByRole("button", { name: "Hint", exact: true }).click();
  await page.goto("/settings");
  await page.getByRole("button", { name: "Dark" }).click();
  const read = (from: typeof page) =>
    from.evaluate(() => Object.entries({ ...localStorage }).sort());
  const before = await read(page);
  expect(before.length).toBeGreaterThan(1);

  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download a backup" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(
    /^unbored-backup-\d{4}-\d\d-\d\d\.json$/,
  );
  const buffer = await readFile(await download.path());

  const other = await (await browser.newContext({ baseURL })).newPage();
  // A game that is still in memory must not come back over the restored one.
  await other.goto("/play/goodnight-windows");
  await other.getByRole("button", { name: /^Row 1, column 1,/ }).click();
  await other.getByRole("link", { name: "History" }).click();
  await other.getByRole("link", { name: "Settings" }).click();

  const choose = async (file: Buffer) => {
    const choosing = other.waitForEvent("filechooser");
    await other.getByRole("button", { name: "Restore from a backup" }).click();
    await (
      await choosing
    ).setFiles({ name: "b.json", mimeType: "application/json", buffer: file });
  };
  // By then the game has added its time to what it keeps.
  await expect(other.getByRole("heading", { level: 1 })).toHaveText("Settings");
  const own = await read(other);
  await choose(buffer.subarray(0, buffer.length / 2));
  await expect(other.getByText(/This backup is damaged/)).toBeVisible();
  expect(await read(other)).toEqual(own);

  await choose(buffer);
  await expect(other.getByRole("dialog")).toContainText("0 history entries");
  await other.getByRole("button", { name: "Replace my data" }).click();
  await expect(other.getByText("Your backup is restored.")).toBeFocused();
  await expect(other.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(other).toHaveURL("/settings");

  const restored = new Map(await read(other));
  for (const [key, value] of before) {
    expect(JSON.parse(restored.get(key)!), key).toEqual(JSON.parse(value));
  }
  await other.goto("/play/goodnight-windows");
  await expect(other.getByRole("button", { name: /, hint$/ })).toBeVisible();
  await other.context().close();
});

test("everything can be deleted, with the keyboard alone", async ({ page }) => {
  // This game stays in memory, and must not save itself again.
  await page.goto("/play/goodnight-windows");
  await page.getByRole("button", { name: /^Row 1, column 1,/ }).click();
  await page.goto("/settings");
  await page.getByRole("button", { name: "Dark" }).click();
  await page.goto("/play/goodnight-windows");
  await page.getByRole("button", { name: /^Row 2, column 2,/ }).click();
  await page.getByRole("link", { name: "History" }).click();
  await page.getByRole("link", { name: "Settings" }).click();
  const keys = () => page.evaluate(() => Object.keys({ ...localStorage }));
  expect((await keys()).length).toBeGreaterThan(1);

  const opener = page.getByRole("button", {
    name: "Delete all my Unbored data",
  });
  await opener.press("Enter");
  await expect(
    page.getByRole("button", { name: "Keep my data" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
  expect((await keys()).length).toBeGreaterThan(1);

  await opener.press("Enter");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(
    page.getByText(/data is deleted from this device/),
  ).toBeFocused();
  expect(await keys()).toEqual([]);
  await expect(page.locator("html")).not.toHaveAttribute("data-theme");
});
