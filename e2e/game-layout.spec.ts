import { expect, test, type Locator } from "@playwright/test";

import { PIXEL_PICTURES } from "@/data/pixel-pictures";
import {
  PIXEL_LEVEL_INFO,
  cluesOf,
  pictureSquares,
} from "@/lib/games/pixel-picture";
import { PIXEL_LEVELS, type PixelPicture } from "@/types/games";

const SCREENS = [
  { width: 360, height: 740 },
  { width: 375, height: 667 },
  { width: 640, height: 900 },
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
    level: /^Medium/,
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
  { path: "/play/pixel-picture", level: /^Easy/, board: "Picture, 5 by 5" },
  { path: "/play/pixel-picture", level: /^Hard/, board: "Picture, 10 by 10" },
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
    isMobile,
  }) => {
    // A desktop window keeps 15px free for its scrollbar, which phones do not.
    test.skip(width < 640 && !isMobile, "only for phones");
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
      const main = await page.getByRole("main").boundingBox();
      const middle = (main?.x ?? 0) + (main?.width ?? 0) / 2;
      expect(Math.abs(box.x + box.width / 2 - middle), where).toBeLessThan(10);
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
        if (path !== "/daily") {
          const another = await boxOf(
            page.getByRole("button", { name: "New puzzle" }),
          );
          expect(another.y, where).toBe(restart.y);
        }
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

/** Every game at every level, and the daily puzzle on each day of a week. */
const PHONE_GAMES = [
  ...[
    { path: "/play/memory-match", levels: ["Easy", "Medium", "Hard"] },
    { path: "/play/word-scramble", levels: ["Easy", "Medium", "Hard"] },
    { path: "/play/tile-slide", levels: ["Easy", "Medium"] },
    {
      path: "/play/mini-sudoku",
      levels: ["4 by 4 Easy", "4 by 4 Hard", "6 by 6 Easy", "6 by 6 Hard"],
    },
    { path: "/play/goodnight-windows", levels: ["Easy", "Medium", "Hard"] },
    { path: "/play/pixel-picture", levels: ["Easy", "Medium", "Hard"] },
  ].map((game) => ({ ...game, day: 31 })),
  ...[25, 26, 27, 28, 29, 30, 31].map((day) => ({
    path: "/daily",
    levels: [null],
    day,
  })),
];

/** Every picture but the one with the longest column clue at each level. */
const PICTURES_WITH_SHORTER_CLUES = PIXEL_LEVELS.flatMap((level) => {
  const longest = (picture: PixelPicture) =>
    Math.max(
      ...cluesOf(
        pictureSquares(picture),
        PIXEL_LEVEL_INFO[level].size,
      ).columns.map((clue) => clue.length),
    );
  const [, ...others] = PIXEL_PICTURES[level].toSorted(
    (a, b) => longest(b) - longest(a),
  );
  return others.map(({ id }) => id);
});

for (const { width, height, badge } of [
  { width: 360, height: 740, badge: false },
  { width: 360, height: 740, badge: true },
  // With the badge too, there is no room for targets of 44px here.
  { width: 375, height: 667, badge: false },
]) {
  test(`every control is above the tab bar at ${width}x${height}${badge ? " with Netlify's badge" : ""}`, async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "only for phones");
    test.slow();
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    // Leaves only the pictures that need the most room as not seen yet.
    await page.addInitScript(
      (seen) => localStorage.setItem("unbored:v1:pixel-pictures", seen),
      JSON.stringify(PICTURES_WITH_SHORTER_CLUES),
    );

    for (const { path, levels, day } of PHONE_GAMES) {
      await page.clock.setFixedTime(new Date(2026, 11, day, 12));
      await page.goto(path);
      if (badge) {
        await page.evaluate(() => {
          const frame = document.createElement("div");
          frame.id = "nl-badge-frame";
          document.body.append(frame);
        });
      }
      const main = page.getByRole("main");
      await expect(main.getByRole("button").nth(5)).toBeVisible();

      for (const level of levels) {
        if (level !== null) {
          await main.getByRole("button", { name: level, exact: true }).click();
          await expect(
            main.getByRole("button", { name: level, exact: true }),
          ).toHaveAttribute("aria-pressed", "true");
        }
        const where = `${path} ${level ?? `on day ${day}`}`;

        /** Where every button is, except the folded help under the game. */
        const controls = () =>
          main.getByRole("button").evaluateAll((buttons) =>
            buttons
              .filter((button) => button.textContent !== "How to play")
              .map((button) => {
                const box = button.getBoundingClientRect();
                return { top: box.top, bottom: box.bottom };
              }),
          );
        const checkFit = async (when: string) => {
          const nav = await boxOf(
            page.getByRole("navigation", { name: "Main" }),
          );
          const boxes = await controls();
          expect(boxes.length, when).toBeGreaterThan(5);
          expect(await page.evaluate(() => window.scrollY), when).toBe(0);
          expect(
            Math.min(...boxes.map(({ top }) => top)),
            when,
          ).toBeGreaterThanOrEqual(0);
          expect(
            Math.max(...boxes.map(({ bottom }) => bottom)),
            when,
          ).toBeLessThanOrEqual(nav.y);
          return boxes;
        };
        const before = await checkFit(where);

        // The squares of a picture are the one exception to 44px targets.
        const squares = main.locator("[data-square]");
        if ((await squares.count()) > 0) {
          const square = await boxOf(squares.first());
          expect(
            Math.min(square.width, square.height),
            where,
          ).toBeGreaterThanOrEqual(24);
          // A hint shows on the board itself, so there is no message.
          await main.getByRole("button", { name: "Hint", exact: true }).click();
          await expect(
            main.getByRole("button", { name: /, filled, hint$/ }),
            where,
          ).toBeInViewport({ ratio: 1 });
          expect(await checkFit(`${where} with a hint`), where).toEqual(before);
          await main.getByRole("button", { name: "Restart" }).click();
          await page.getByRole("button", { name: "Yes, start again" }).click();
          continue;
        }

        // A message is on the screen too, and moves or covers no control.
        const hint = main.getByRole("button", {
          name: /^(Hint|Reveal next letter)/,
        });
        if ((await hint.count()) > 0) {
          await hint.click();
          const message = main.getByText(/^(Hint: |Letter 1 is )/);
          await expect(message, where).toBeInViewport({ ratio: 1 });
          const after = await checkFit(`${where} with a message`);
          // Word Scramble's letter moves up to the answer; the last buttons stay.
          expect(after.slice(-3), where).toEqual(before.slice(-3));
          const box = await boxOf(message);
          const covered = await main.getByRole("button").evaluateAll(
            (buttons, { x, y, right, bottom }) =>
              buttons.filter((button) => {
                const other = button.getBoundingClientRect();
                return (
                  other.left < right - 1 &&
                  other.right > x + 1 &&
                  other.top < bottom - 1 &&
                  other.bottom > y + 1
                );
              }).length,
            box,
          );
          expect(covered, where).toBe(0);
          await main.getByRole("button", { name: "Restart" }).click();
          await page.getByRole("button", { name: "Yes, start again" }).click();
        }
      }
    }
  });
}

test("Word Scramble's messages never move its buttons on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/play/word-scramble");
  await page.getByRole("button", { name: "Hard", exact: true }).click();
  const skip = page.getByRole("button", { name: "Skip", exact: true });
  const { y } = await boxOf(skip);
  // The last message goes with the board after a moment, so everything is
  // measured inside the page.
  const tops = await skip.evaluate(async (button) => {
    const found: number[] = [];
    for (let word = 0; word < 10; word++) {
      (button as HTMLButtonElement).click();
      await new Promise((resolve) => setTimeout(resolve, 50));
      found.push(button.getBoundingClientRect().y);
    }
    return found;
  });
  expect(tops).toEqual(Array(10).fill(y));
});
