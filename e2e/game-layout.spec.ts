import { expect, test, type Locator } from "@playwright/test";

const SCREENS = [
  { width: 360, height: 740 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];

/** `square` is what must be as wide as it is high. */
const BOARDS = [
  { path: "/play/memory-match", level: /^Easy/, board: "Memory cards" },
  {
    path: "/play/memory-match",
    level: /^Medium/,
    board: "Memory cards",
    square: true,
  },
  { path: "/play/memory-match", level: /^Hard/, board: "Memory cards" },
  { path: "/play/word-scramble", level: /^Hard/, board: "Letters to use" },
  {
    path: "/play/tile-slide",
    level: /^Easy/,
    board: "Board, 3 by 3",
    square: true,
  },
  {
    path: "/play/tile-slide",
    level: /^Normal/,
    board: "Board, 4 by 4",
    square: true,
  },
  {
    path: "/play/mini-sudoku",
    level: /^4 by 4 Easy/,
    board: "Sudoku, 4 by 4",
    square: true,
  },
  {
    path: "/play/mini-sudoku",
    level: /^6 by 6 Easy/,
    board: "Sudoku, 6 by 6",
    square: true,
  },
  {
    path: "/play/goodnight-windows",
    level: /^Hard/,
    board: "Windows, 5 by 5",
    square: true,
  },
  // A Thursday, so the daily puzzle is Goodnight Windows.
  {
    path: "/daily",
    board: "Windows, 4 by 4",
    square: true,
  },
];

async function boxOf(target: Locator) {
  const box = await target.boundingBox();
  if (box === null) {
    throw new Error("not on the page");
  }
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
}

test("pieces stay big enough to tap on a phone on its side", async ({
  page,
}) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [path, level, piece] of [
    ["/play/memory-match", /^Hard/, /^Card 1,/],
    ["/play/mini-sudoku", /^6 by 6 Easy/, /^Row 1, column 1/],
    ["/play/goodnight-windows", /^Hard/, /^Row 1, column 1/],
  ] as const) {
    await page.goto(path);
    await page.getByRole("button", { name: level }).click();
    const box = await boxOf(page.getByRole("button", { name: piece }));
    expect(Math.min(box.width, box.height), path).toBeGreaterThanOrEqual(40);
  }
});

for (const { width, height } of SCREENS) {
  test(`every board fits the screen at ${width}x${height}`, async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.clock.setFixedTime(new Date(2026, 11, 31, 12));

    for (const { path, level, board: name, square } of BOARDS) {
      const where = `${path} ${name}`;
      await page.goto(path);
      if (level) {
        await page.getByRole("button", { name: level }).click();
      }
      const board = page.getByLabel(name, { exact: true });
      await expect(board, where).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => window.scrollY), where).toBe(0);

      // Reduced motion is on, so nothing on the page may be moving.
      const moving = await page.evaluate(
        () =>
          document
            .getAnimations()
            .filter(({ playState }) => playState === "running").length,
      );
      expect(moving, where).toBe(0);

      const box = await boxOf(board);
      const nav = await boxOf(page.getByRole("navigation", { name: "Main" }));
      expect(box.bottom, where).toBeLessThanOrEqual(
        width < 640 ? nav.y : height,
      );
      expect(box.width, where).toBeLessThanOrEqual(640);
      // As large as possible: boards fill the page on a phone.
      expect(box.width, where).toBeGreaterThan(width < 640 ? 300 : 500);
      if (square) {
        expect(Math.abs(box.width - box.height), where).toBeLessThan(1.5);
      }
      if (path === "/play/mini-sudoku") {
        await expect(page.getByLabel("Numbers"), where).toBeInViewport({
          ratio: 1,
        });
      }

      const sideways = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(sideways, where).toBeLessThanOrEqual(0);

      // In the middle of the page, with everything else below it.
      expect(Math.abs(box.x + box.width / 2 - width / 2), where).toBeLessThan(
        10,
      );
      const about = page.getByRole("region", { name: "About this game" });
      const toggle = about.getByRole("button", { name: "How to play" });
      const help = about.getByText(/^With a keyboard/);
      await expect(help, where).toBeHidden();
      expect((await boxOf(about)).y, where).toBeGreaterThanOrEqual(box.bottom);
      if (width >= 640) {
        // The header is one row, and the buttons are on the screen too.
        const title = await boxOf(page.getByRole("heading", { level: 1 }));
        const restart = await boxOf(
          page.getByRole("button", { name: "Restart" }),
        );
        expect(restart.y, where).toBeLessThan(title.bottom);
        for (const hint of await page
          .getByRole("button", { name: /^(Hint|Reveal next letter)/ })
          .all()) {
          await expect(hint, where).toBeInViewport({ ratio: 1 });
        }
      }
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await expect(help, where).toBeVisible();
    }
  });
}
