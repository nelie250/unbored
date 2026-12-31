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

  test(`the navigation is a sidebar beside every page at ${name}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    for (const path of [
      "/",
      "/pick",
      "/play",
      "/play/mini-sudoku",
      "/unwind",
    ]) {
      await page.goto(path);
      const sidebar = page.getByRole("banner");
      const { left, top, right, bottom } = await boxOf(sidebar);
      expect([left, top, bottom], path).toEqual([0, 0, viewport.height]);
      expect(right, path).toBeLessThanOrEqual(240);
      expect((await boxOf(page.getByRole("main"))).left).toBeGreaterThanOrEqual(
        right,
      );
      // Every link is a row of its own, with Settings at the bottom.
      const links = await sidebar.getByRole("link").all();
      expect(links).toHaveLength(6);
      let end = 0;
      for (const link of links) {
        const box = await boxOf(link);
        expect(box.top, path).toBeGreaterThanOrEqual(end);
        expect(box.bottom - box.top).toBeCloseTo(48, 0);
        end = box.bottom;
      }
      expect(end).toBeGreaterThan(viewport.height - 48);
    }
  });

  test(`Home is a dashboard at ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const main = page.getByRole("main");
    const surprise = page.getByRole("button", { name: "Surprise me" });
    const pick = await boxOf(main.getByRole("link", { name: "Help me pick" }));
    const unwind = await boxOf(page.getByRole("link", { name: "Unwind" }));
    const daily = await boxOf(
      page.getByRole("region", { name: "Today's puzzle" }),
    );
    const week = await boxOf(page.getByRole("region", { name: "This week" }));
    const games = page.getByRole("region", { name: "Quick games" });
    const gamesBox = await boxOf(games);
    const suggested = page.getByRole("region", { name: "Suggested activity" });
    const deck = await boxOf(suggested);

    await expect(
      page.getByRole("heading", { name: "What do you feel like doing?" }),
    ).toBeVisible();
    expect(pick.top).toBe(unwind.top);
    expect(pick.bottom - pick.top).toBe(44);
    expect(daily.left).toBeGreaterThan(deck.right);
    expect(week.left).toBe(daily.left);
    expect(week.top).toBeGreaterThan(daily.bottom);
    expect(gamesBox.top).toBeGreaterThan(Math.max(deck.bottom, week.bottom));

    // All six games are in one row.
    const tiles = await Promise.all(
      (await games.getByRole("listitem").all()).map(boxOf),
    );
    expect(tiles).toHaveLength(6);
    expect(new Set(tiles.map((tile) => tile.top)).size).toBe(1);
    if (viewport.height >= 900) {
      expect(gamesBox.bottom).toBeLessThan(viewport.height);
    }

    // An activity takes the place of the examples, and nothing above it moves.
    const before = await boxOf(surprise);
    await surprise.click();
    await expect(suggested.getByRole("heading", { level: 2 })).toBeVisible();
    expect(await boxOf(surprise)).toEqual(before);
    const card = await boxOf(suggested);
    expect([card.left, card.top, card.right]).toEqual([
      deck.left,
      deck.top,
      deck.right,
    ]);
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

test("a page opened from further down starts at the top, beside the sidebar", async ({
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
    const main = await boxOf(page.getByRole("main"));
    expect(main.top).toBe(0);
    expect(main.left).toBeGreaterThanOrEqual((await boxOf(header)).right);
  }
});

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 1366, height: 768 },
]) {
  test(`Help me pick has a panel with the answers, the button and the activity at ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/pick");
    const button = page.getByRole("button", { name: "Pick for me" });
    const before = await boxOf(button);
    const question = await boxOf(page.getByRole("group").first());
    expect(before.bottom).toBeLessThan(viewport.height);
    expect(before.left).toBeGreaterThan(question.right);
    const answers = page.getByRole("main").locator("dl");
    const list = await boxOf(answers);
    expect(list.top).toBeGreaterThan(question.top);
    expect(list.bottom).toBeLessThan(before.top);

    // It follows the answers at once.
    await page.getByText("Motivated", { exact: true }).click();
    await expect(answers).toContainText(/Feeling\s*Motivated/);

    // However far down the questions are, it stays in view.
    await page.setViewportSize({ width: viewport.width, height: 400 });
    await page.evaluate(() => window.scrollTo(0, 200));
    await expect(button).toBeInViewport({ ratio: 1 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.setViewportSize(viewport);

    await button.click();
    const card = page.getByRole("article");
    await expect(card.getByRole("heading", { level: 2 })).toBeFocused();
    expect(await boxOf(button)).toEqual(before);
    const cardBox = await boxOf(card);
    expect(cardBox.top).toBeGreaterThan(before.bottom);
    expect(cardBox.left).toBe(before.left);
    expect(cardBox.top).toBeLessThan(viewport.height / 2 + 50);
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
