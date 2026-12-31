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
  let box: Awaited<ReturnType<Locator["boundingBox"]>> = null;
  // Help me pick shows another `<main>` for a moment while it loads.
  await expect(async () => {
    box = await target.boundingBox();
    expect(box, `${target}`).not.toBeNull();
  }).toPass();
  const { x, y, width, height } = box!;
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
      expect(right, path).toBe(76);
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

  test(`Home has its parts in place at ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const main = page.getByRole("main");
    const surprise = page.getByRole("button", { name: "Surprise me" });
    const pick = await boxOf(main.getByRole("link", { name: "Help me pick" }));
    const daily = await boxOf(
      page.getByRole("region", { name: "Today's puzzle" }),
    );
    const streak = await boxOf(
      page.getByRole("region", { name: "Streak card" }),
    );
    const shelf = page.getByRole("region", { name: "The game shelf" });
    const suggested = page.getByRole("region", { name: "Suggested activity" });
    const deck = await boxOf(suggested);
    const button = await boxOf(surprise);

    // A round button beside the cards.
    expect(button.right - button.left).toBeCloseTo(196, 0);
    expect(button.bottom - button.top).toBeCloseTo(196, 0);
    expect(button.right).toBeLessThan(deck.left);
    expect(pick.bottom - pick.top).toBeCloseTo(44, 0);

    if (viewport.width >= 1280) {
      expect(daily.left).toBeGreaterThan(deck.right);
      expect(streak.left).toBe(daily.left);
      expect(streak.top).toBeGreaterThan(daily.bottom);
    } else {
      expect(daily.top).toBeGreaterThan(deck.bottom);
      expect(streak.top).toBe(daily.top);
    }

    // The six boxes stand on one shelf.
    const boxes = await Promise.all(
      (await shelf.getByRole("listitem").all()).map(boxOf),
    );
    expect(boxes).toHaveLength(6);
    expect(boxes[0].top).toBeGreaterThan(Math.max(deck.bottom, streak.bottom));
    for (const box of boxes) {
      expect(box.bottom).toBeCloseTo(boxes[0].bottom, 0);
    }

    // An activity takes the place of the deck, and the buttons do not move.
    await surprise.click();
    await expect(suggested.getByRole("heading", { level: 2 })).toBeVisible();
    expect(await boxOf(surprise)).toEqual(button);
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

for (const viewport of SIZES) {
  test(`the sidebar opens over the page on hover and for the keyboard at ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/play");
    const sidebar = page.getByRole("banner");
    const links = await sidebar.getByRole("link").all();
    const word = sidebar.getByText("Help me pick", { exact: true });
    const title = page.getByRole("heading", { level: 1 });
    const width = async () => {
      const { left, right } = await boxOf(sidebar);
      return right - left;
    };
    /** The icons and the page, which may not move. */
    const places = async () => [
      await boxOf(title),
      ...(await Promise.all(
        links.map((link) => boxOf(link.locator("svg").first())),
      )),
    ];
    expect(await width()).toBe(76);
    await expect(word).toHaveCSS("opacity", "0");
    for (const link of links) {
      const { left, right } = await boxOf(link);
      expect(right - left).toBeGreaterThanOrEqual(44);
      expect(right).toBeLessThanOrEqual(76);
    }
    const before = await places();

    await links[1].hover();
    await expect.poll(width).toBe(240);
    await expect(word).toHaveCSS("opacity", "1");
    expect(await places()).toEqual(before);
    await page.mouse.move(viewport.width - 100, 300);
    await expect.poll(width).toBe(76);
    await expect(word).toHaveCSS("opacity", "0");

    // Tab: the skip link, then the first page. It closes again after the last.
    await page.keyboard.press("Tab");
    expect(await width()).toBe(76);
    await page.keyboard.press("Tab");
    await expect(links[0]).toBeFocused();
    await expect.poll(width).toBe(240);
    await expect(word).toHaveCSS("opacity", "1");
    expect(await places()).toEqual(before);
    for (let step = 0; step < links.length; step += 1) {
      await page.keyboard.press("Tab");
    }
    await expect.poll(width).toBe(76);
  });
}

test("the sidebar slides open slowly, but not with reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const sidebar = page.getByRole("banner");
  for (const [reducedMotion, property] of [
    ["no-preference", "width"],
    ["reduce", "none"],
  ] as const) {
    await page.emulateMedia({ reducedMotion });
    await page.goto("/play");
    await sidebar.getByRole("link", { name: "Saved" }).hover();
    await expect(sidebar).toHaveCSS("transition-property", property);
    if (property === "width") {
      await expect(sidebar).toHaveCSS("transition-duration", "0.5s");
    }
    await expect(sidebar).toHaveCSS("width", "240px");
    await page.mouse.move(1300, 300);
    await expect(sidebar).toHaveCSS("width", "76px");
  }
});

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
    // The mouse is still on the sidebar, which is open over the page.
    expect(main.left).toBeGreaterThanOrEqual(76);
  }
});

test("Continue goes to what is not finished, from any page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/play/tile-slide");
  const link = page.getByRole("banner").getByRole("link", { name: "Continue" });
  await expect(page.getByRole("button", { name: /can move$/ })).not.toHaveCount(
    0,
  );
  await expect(link).toHaveCount(0);
  await page
    .getByRole("button", { name: /can move$/ })
    .first()
    .click();
  await page.getByRole("banner").getByRole("link", { name: "History" }).click();
  await link.click();
  const row = page.getByRole("region", { name: "Pick up where you left off" });
  await expect(row).toBeInViewport({ ratio: 1 });
  await row.getByRole("link", { name: /Tile Slide/ }).click();
  await expect(page).toHaveURL("/play/tile-slide");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Tile Slide",
  );
});

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 1366, height: 768 },
]) {
  test(`Help me pick has a receipt with the answers and the button, over the activity, at ${viewport.width}px`, async ({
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
    // Both tilt a little, so they are only about as far to the left.
    expect(Math.abs(cardBox.left - before.left)).toBeLessThan(32);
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
