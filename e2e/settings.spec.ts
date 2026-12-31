import { expect, test } from "@playwright/test";

const CANVAS = { light: "rgb(214, 241, 225)", dark: "rgb(15, 58, 45)" };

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
        `meta[name=theme-color]:not([content="${theme === "dark" ? "#0f3a2d" : "#d6f1e1"}"])`,
      ),
    ).toHaveCount(0);
    expect(await canvas()).toBe(CANVAS[theme]);

    await page.getByRole("button", { name: "Match my device" }).click();
    await expect.poll(canvas).toBe(CANVAS[colorScheme]);
  }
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
