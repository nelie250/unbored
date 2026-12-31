import { expect, test, type Locator } from "@playwright/test";

/** From 1024px up pages have layouts of their own; phones are not affected. */
const SIZES = [
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

test.skip(({ isMobile }) => isMobile, "Only for computers");

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

async function boxOf(target: Locator) {
  const box = await target.boundingBox();
  if (box === null) {
    throw new Error(`Not visible: ${target}`);
  }
  const { x, y, width, height } = box;
  return { left: x, top: y, right: x + width, bottom: y + height };
}

for (const viewport of SIZES) {
  const name = `${viewport.width}px`;

  test(`Home has two columns, all on the screen, at ${name}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const header = await boxOf(page.getByRole("banner"));
    const surprise = page.getByRole("button", { name: "Surprise me" });
    const pick = await boxOf(
      page.getByRole("main").getByRole("link", { name: "Help me pick" }),
    );
    const unwind = await boxOf(page.getByRole("link", { name: "Unwind" }));
    const daily = page.getByRole("region", { name: "Today's puzzle" });
    const suggested = page.getByRole("region", { name: "Suggested activity" });
    const title = await boxOf(page.getByRole("heading", { level: 1 }));
    const dailyBox = await boxOf(daily);
    const deck = await boxOf(suggested);

    expect(title.top).toBeGreaterThanOrEqual(header.bottom);
    expect(dailyBox.top).toBeGreaterThanOrEqual(header.bottom);
    expect(dailyBox.left).toBeGreaterThan(unwind.right);
    expect(deck.top).toBeGreaterThanOrEqual(dailyBox.bottom);
    expect(deck.bottom).toBeLessThanOrEqual(viewport.height);
    expect(pick.top).toBe(unwind.top);
    expect(pick.bottom - pick.top).toBe(44);

    // An activity takes the first place, and nothing on the left moves.
    const before = await boxOf(surprise);
    await surprise.click();
    await expect(suggested.getByRole("heading", { level: 2 })).toBeVisible();
    expect(await boxOf(surprise)).toEqual(before);
    expect((await boxOf(suggested)).top).toBe(dailyBox.top);
    expect((await boxOf(daily)).top).toBeGreaterThan(dailyBox.top);
  });

  test(`Settings are rows with the control at the end at ${name}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/settings");
    const main = await boxOf(page.getByRole("main"));
    expect(main.right - main.left).toBeLessThanOrEqual(720);

    // On a usual screen the last card fits too, with room under it.
    const source = page.getByRole("link", { name: /GitHub/ });
    if (viewport.height >= 900) {
      expect((await boxOf(source)).bottom).toBeLessThan(viewport.height - 16);
    }
    const footer = await boxOf(page.getByRole("contentinfo"));
    expect(footer.top - (await boxOf(source)).bottom).toBeGreaterThan(48);

    const theme = page.getByRole("group", { name: "Theme" });
    const bar = await boxOf(theme);
    expect(bar.right - bar.left).toBeLessThanOrEqual(360);
    for (const choice of ["Light", "Dark", "Auto"]) {
      const button = theme.getByRole("button", { name: choice });
      await button.click();
      const segment = await boxOf(button);
      const check = await boxOf(
        theme.locator("[data-check]").filter({ visible: true }),
      );
      expect(check.left).toBeGreaterThan(segment.left);
      expect(check.right).toBeLessThan(segment.right);
      expect(check.top).toBeGreaterThan(segment.top);
      expect(check.bottom).toBeLessThan(segment.bottom);
      // Choosing another one does not change the size of the bar.
      expect(await boxOf(theme)).toEqual(bar);
    }

    const sound = page.getByRole("switch", { name: "Play sound on Unwind" });
    await sound.press("Space");
    await expect(sound).toBeChecked();
    const download = page.getByRole("button", { name: "Download a backup" });
    const restore = page.getByRole("button", { name: "Restore from a backup" });
    const remove = page.getByRole("button", {
      name: "Delete all my Unbored data",
    });
    expect((await boxOf(download)).top).toBe((await boxOf(restore)).top);
    // Every control ends at the same line.
    for (const control of [sound, restore, remove]) {
      expect((await boxOf(control)).right).toBeCloseTo(bar.right, 0);
    }
  });
}

test("a page opened from further down starts under the header", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 500 });
  await page.goto("/play");
  for (const [link, path] of [
    ["Home", "/"],
    ["Settings", "/settings"],
    ["Help me pick", "/pick"],
    ["Home", "/"],
  ]) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const header = page.getByRole("banner");
    await header.getByRole("link", { name: link }).click();
    await expect(page).toHaveURL(path);
    await expect
      .poll(() => page.evaluate(() => window.scrollY), { message: path })
      .toBe(0);
    const title = await boxOf(page.getByRole("heading", { level: 1 }));
    expect(title.top).toBeGreaterThanOrEqual((await boxOf(header)).bottom);
  }
});

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 1366, height: 768 },
]) {
  test(`Pick for me stays in view at ${viewport.width}px, above the activity`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/pick");
    const button = page.getByRole("button", { name: "Pick for me" });
    const before = await boxOf(button);
    const question = await boxOf(page.getByRole("group").first());
    expect(before.bottom).toBeLessThan(viewport.height);
    expect(before.left).toBeGreaterThan(question.right);
    expect(before.top).toBeCloseTo(question.top, 0);

    await button.click();
    const card = page.getByRole("article");
    await expect(card.getByRole("heading", { level: 2 })).toBeFocused();
    expect(await boxOf(button)).toEqual(before);
    const cardBox = await boxOf(card);
    expect(cardBox.top).toBeGreaterThan(before.bottom);
    expect(cardBox.left).toBe(before.left);

    // However far down, it stays right under the header.
    await page.setViewportSize({ width: viewport.width, height: 400 });
    await page.evaluate(() => window.scrollTo(0, 300));
    const header = await boxOf(page.getByRole("banner"));
    await expect.poll(async () => (await boxOf(button)).top).toBe(80);
    expect(header.bottom).toBeLessThan(80);
  });

  test(`Saved and History look the same when empty at ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    const places = [];
    for (const path of ["/saved", "/history"]) {
      await page.goto(path);
      const main = page.getByRole("main");
      const title = await boxOf(main.getByRole("heading", { level: 1 }));
      const message = await boxOf(main.getByText(/^Nothing/));
      const button = await boxOf(
        main.getByRole("link", { name: "Surprise me" }),
      );
      expect(message.left).toBeGreaterThan(title.right);
      places.push({
        title: [title.left, title.top],
        message: [message.left, message.top],
        button,
      });
    }
    expect(places[0]).toEqual(places[1]);
  });
}
