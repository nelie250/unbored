import {
  chromium,
  expect,
  test,
  type Locator,
  type Page,
} from "@playwright/test";

import { activities } from "@/data/activities";
import { createLightsGame, solveLights } from "@/lib/games/lights";
import { seededRandom } from "@/lib/games/random";
import { nextPicture, pictureSquares } from "@/lib/games/pixel-picture";
import { createSudokuGame } from "@/lib/games/sudoku";
import { createWordScrambleGame } from "@/lib/games/word-scramble";
import { APP_SHELL_URLS } from "@/lib/sw";
import type { Activity } from "@/types/activity";

/**
 * Replaces the page's Math.random with a small seeded generator, and returns
 * the same one, so a test can work out the puzzle the page will make.
 */
async function seedRandom(page: Page): Promise<() => number> {
  await page.evaluate(() => {
    let state = 7;
    Math.random = () => {
      state = (state * 16807) % 2147483647;
      return state / 2147483647;
    };
  });
  let state = 7;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/** Makes "Surprise me" hand out one chosen activity, for the whole test. */
async function nextActivity(page: Page, find: (item: Activity) => boolean) {
  const index = activities.findIndex(find);
  expect(index).toBeGreaterThanOrEqual(0);
  await page.addInitScript(
    (value) => {
      Math.random = () => value;
    },
    (index + 0.5) / activities.length,
  );
  return activities[index];
}

test("Surprise me: accept, tick the steps, finish and see it in History", async ({
  page,
}) => {
  await nextActivity(page, (item) => item.play === undefined);
  await page.goto("/");
  await page.getByRole("button", { name: "Surprise me" }).click();

  const card = page.getByRole("article");
  const title = await card.getByRole("heading", { level: 2 }).innerText();
  await card.getByRole("button", { name: "Let's do it" }).click();
  await expect(card.getByText("In progress")).toBeVisible();

  const steps = card.getByRole("checkbox");
  const stepCount = await steps.count();
  expect(stepCount).toBeGreaterThanOrEqual(2);
  for (const step of await steps.all()) {
    await step.check();
  }
  await expect(
    card.getByText(`${stepCount} of ${stepCount} done`),
  ).toBeVisible();
  // Ticking everything must not finish the activity on its own.
  await expect(card.getByText("In progress")).toBeVisible();

  await card.getByRole("button", { name: "I did it" }).click();
  await expect(card.getByText("Nice! Your streak has started.")).toBeVisible();

  await page.getByRole("link", { name: "History" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("History");
  // Next.js keeps the previous page hidden in the DOM, so look inside History.
  await expect(
    page.getByRole("region", { name: "Today" }).getByText(title),
  ).toBeVisible();
  await expect(page.getByText("1 activity completed")).toBeVisible();
});

test("Help me pick: the suggestion fits the answers, and can be saved", async ({
  page,
}) => {
  await page.goto("/pick");
  await page.getByText("Lonely", { exact: true }).click();
  await page.getByText("15 min", { exact: true }).click();
  await page.getByRole("button", { name: "Pick for me" }).click();
  await expect(page).toHaveURL(/mood=lonely/);
  await expect(page).toHaveURL(/time=15/);

  const heading = page.getByRole("article").getByRole("heading", { level: 2 });
  await expect(heading).toBeFocused();
  const title = await heading.innerText();
  const activity = activities.find((item) => item.title === title);
  expect(activity?.moods).toContain("lonely");
  expect(activity?.minutes).toBeLessThanOrEqual(15);

  await page.getByRole("button", { name: "Save" }).click();
  await page.getByRole("link", { name: "Saved" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Saved");
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
});

test("keyboard only: skip the navigation and start an activity", async ({
  page,
  isMobile,
}) => {
  await nextActivity(page, (item) => item.play === undefined);
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();

  if (isMobile) {
    // The gear is at the top of the page there.
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("main").getByRole("link", { name: "Settings" }),
    ).toBeFocused();
  }
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Surprise me" })).toBeFocused();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Let's do it" }).press("Enter");
  await expect(page.getByRole("heading", { name: "Your steps" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(page.getByRole("checkbox").first()).toBeChecked();

  // The skip link must reach the new page, not the hidden previous one.
  await page.getByRole("link", { name: "History" }).press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("History");
  await page.getByRole("link", { name: "Skip to content" }).press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});

test("every card of the deck shows its words, and opens its activity", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height] of isMobile
    ? [
        [360, 740],
        [390, 844],
      ]
    : [
        [1024, 768],
        [1440, 900],
      ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const cards = page.getByRole("button", { name: /^Open: / });
    await expect(cards).toHaveCount(3);
    // The same on phones as on a desktop: the minutes and a drawing too.
    for (const card of await cards.all()) {
      await expect(card.getByText(/^\d+ min$/)).toBeVisible();
      await expect(card.locator("svg")).toBeVisible();
    }
    // Just past both ends of each line, its own card is still on top. On the
    // left that leaves room for the hard shadow of the card in the middle.
    const covered = await cards.evaluateAll((buttons) =>
      buttons.flatMap((button) => {
        const texts = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
        const problems: string[] = [];
        while (texts.nextNode()) {
          if (!texts.currentNode.parentElement?.checkVisibility()) {
            continue;
          }
          const range = document.createRange();
          range.selectNodeContents(texts.currentNode);
          for (const line of range.getClientRects()) {
            const y = (line.top + line.bottom) / 2;
            for (const x of [line.left - 4, line.right + 2]) {
              if (!button.contains(document.elementFromPoint(x, y))) {
                problems.push(texts.currentNode.textContent ?? "");
              }
            }
          }
        }
        return problems;
      }),
    );
    expect(covered, `${width}px`).toEqual([]);

    for (const title of [
      "Take five slow breaths",
      "Sketch the object closest to you",
      "Walk down a new street",
    ]) {
      await page.goto("/");
      await page.getByRole("button", { name: `Open: ${title}` }).press("Enter");
      const heading = page.getByRole("article").getByRole("heading").first();
      await expect(heading).toHaveText(title);
      await expect(heading).toBeFocused();
    }
  }
});

test("works offline after one visit", async ({ page, context }) => {
  // Saves the whole app first, then opens every page, so it grows with the app.
  test.slow();

  await page.goto("/");
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);

  for (const [path, heading] of [
    ["/pick", "Help me pick"],
    ["/saved", "Saved"],
    ["/history", "History"],
    ["/unwind", "Unwind"],
    ["/play", "Pick a game, any game."],
    ["/daily", "Daily puzzle"],
    ["/play/memory-match", "Memory Match"],
    ["/play/tile-slide", "Tile Slide"],
    ["/play/word-scramble", "Word Scramble"],
    ["/play/mini-sudoku", "Mini Sudoku"],
    ["/play/goodnight-windows", "Goodnight Windows"],
    ["/never-seen", "You're offline"],
  ] as [string, string | RegExp][]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
  }

  await page.goto("/");
  await page.getByRole("button", { name: "Surprise me" }).click();
  await expect(page.getByRole("article")).toBeVisible();
});

test("the footer and background come back after leaving Unwind", async ({
  page,
}) => {
  const footer = page.getByRole("contentinfo");
  const background = page.locator(".aurora");

  await page.goto("/");
  await page.getByRole("link", { name: "Unwind" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Unwind");
  await expect(footer).toBeHidden();
  await expect(background).toBeHidden();

  await page.getByRole("link", { name: "Home" }).click();
  await expect(footer).toBeVisible();
  await expect(background).toBeVisible();

  await page.goBack();
  await expect(footer).toBeHidden();
  await page.goForward();
  await expect(footer).toBeVisible();

  // Opening Unwind directly hides them too.
  await page.goto("/unwind");
  await expect(footer).toBeHidden();
});

test("Memory Match: play a whole game from the hub", async ({ page }) => {
  // Many presses, so allow for a busy computer.
  test.slow();

  await page.goto("/");
  await page.getByRole("link", { name: "Play", exact: true }).click();
  await page.getByRole("link", { name: "Play Memory Match" }).click();

  const card = (number: number) =>
    page.getByRole("button", { name: new RegExp(`^Card ${number},`) });
  await expect(card(1)).toBeVisible();

  // Turn over every card once to learn the pictures, then take the pairs.
  const places = new Map<string, number[]>();
  for (let number = 1; number <= 12; number += 1) {
    await card(number).click();
    const label = (await card(number).getAttribute("aria-label")) ?? "";
    const picture = label.split(", ")[1];
    places.set(picture, [...(places.get(picture) ?? []), number]);
  }
  expect(places.size).toBe(6);
  for (const [first, second] of places.values()) {
    const label = await card(first).getAttribute("aria-label");
    if (label?.endsWith("matched")) {
      continue;
    }
    // Let any open cards turn back over first.
    await expect(card(first)).toHaveAccessibleName(/face down$/);
    await expect(card(second)).toHaveAccessibleName(/face down$/);
    await card(first).click();
    await card(second).click();
  }

  await expect(
    page.getByRole("heading", { name: /^Nice! \d+ moves in \d+:\d\d$/ }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Play again" }).click();
  await expect(page.getByText(/^Best on Easy:/)).toContainText("moves in");
});

test("Tile Slide: solve a fixed board by tapping and with arrow keys", async ({
  page,
}) => {
  await page.goto("/play");
  await page.getByRole("link", { name: "Play Tile Slide" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Tile Slide",
  );
  // The same board every time; its solution is checked in tile-slide.test.ts.
  await page.evaluate(() => {
    Math.random = () => 0;
  });
  await page.getByRole("button", { name: "New puzzle" }).click();

  const tiles = page.getByRole("group", { name: "Board, 3 by 3" });
  await expect(tiles.getByRole("button")).toHaveText([
    "1",
    "6",
    "4",
    "3",
    "8",
    "7",
    "2",
    "5",
  ]);
  for (const tile of [6, 3, 2, 5, 8]) {
    await tiles.getByRole("button", { name: `Tile ${tile}, can move` }).click();
    await expect(
      tiles.getByRole("button", { name: `Tile ${tile}, can move` }),
    ).toBeFocused();
  }
  for (const arrow of ["Down", "Right", "Up", "Up", "Left"]) {
    await page.keyboard.press(`Arrow${arrow}`);
  }

  await expect(page.getByText("Solved in 10 moves")).toBeAttached();
  await expect(
    page.getByRole("heading", { name: /^Nice! 10 moves in \d+:\d\d$/ }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Play again" }).click();
  await expect(page.getByText(/^Best on Easy:/)).toContainText("10 moves");
});

test("Word Scramble: solve a round from a fixed seed", async ({ page }) => {
  test.slow();

  await page.goto("/play");
  await page.getByRole("link", { name: "Play Word Scramble" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Word Scramble",
  );

  const { words } = createWordScrambleGame("hard", await seedRandom(page));
  await page.getByRole("button", { name: /^Hard/ }).click();

  const rack = page.getByRole("group", { name: "Letters to use" });
  const answer = page.getByRole("group", { name: /^Your answer/ });
  for (const [index, word] of words.entries()) {
    await expect(
      page.getByRole("heading", { name: `Word ${index + 1} of 10` }),
    ).toBeVisible();
    const letters = await rack.getByRole("button").allInnerTexts();
    expect(letters.join("").toLowerCase()).not.toBe(word);

    if (index === 0) {
      // By tapping, with one letter taken back and placed again.
      for (const letter of word.toUpperCase()) {
        await rack
          .getByRole("button", { name: `Letter ${letter}`, exact: true })
          .first()
          .click();
      }
      await answer.getByRole("button").last().click();
      await page.keyboard.press(word.slice(-1));
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      await page.getByRole("button", { name: "Check" }).click();
    } else if (index === 1) {
      await page.getByRole("button", { name: "Skip" }).click();
      await expect(
        page.getByText(`Skipped. The word was “${word}”.`),
      ).toBeVisible();
      continue;
    } else if (index === 2) {
      await page.getByRole("button", { name: /^Reveal next letter/ }).click();
      await page.keyboard.type(word.slice(1));
      await page.getByRole("button", { name: "Check" }).click();
    } else {
      await page.keyboard.type(word);
      await page.keyboard.press("Enter");
    }
    await expect(
      page.getByText(`Correct! The word was “${word}”.`),
    ).toBeVisible();
  }

  await expect(
    page.getByRole("heading", {
      name: /^Nice! 9 of 10 words in \d+:\d\d, 1 hint$/,
    }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Play again" }).click();
  await expect(page.getByText(/^Best on Hard:/)).toContainText("9 of 10 words");
});

test("Mini Sudoku: solve a puzzle from a fixed seed", async ({ page }) => {
  test.slow();

  await page.goto("/play");
  await page.getByRole("link", { name: "Play Mini Sudoku" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Mini Sudoku",
  );

  const { start, solution } = createSudokuGame(
    "6-harder",
    await seedRandom(page),
  );
  await page.getByRole("button", { name: /^6 by 6 Hard/ }).click();

  const cells = page.getByRole("grid").getByRole("button");
  await expect(cells).toHaveText(start.map((number) => String(number || "")));
  const open = start.flatMap((number, index) => (number ? [] : [index]));
  await expect(cells.nth(open[0])).toHaveAttribute("tabindex", "0");
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  await page.getByRole("button", { name: "Hint" }).click();
  for (const [turn, index] of open.slice(1).entries()) {
    await cells.nth(index).click();
    if (turn % 2 === 0) {
      await page.keyboard.press(String(solution[index]));
    } else {
      await page
        .getByRole("button", { name: `Write ${solution[index]}` })
        .click();
    }
    await expect(cells.nth(index)).toHaveText(String(solution[index]));
  }

  await expect(
    page.getByRole("heading", { name: /^Nice! \d+:\d\d with 1 hint$/ }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Play again" }).click();
  await expect(page.getByText(/^Best on 6 by 6 Hard:/)).toContainText(
    "with 1 hint",
  );
});

test("Goodnight Windows: from Surprise me to a solved puzzle in History", async ({
  page,
}) => {
  await nextActivity(page, (item) => item.play === "goodnight-windows");
  await page.goto("/");
  await page.getByRole("button", { name: "Surprise me" }).click();
  await page.getByRole("link", { name: "Play now" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Goodnight Windows",
  );
  const { lights, par } = createLightsGame("hard", await seedRandom(page));
  const solution = solveLights(lights, 5) ?? [];
  expect(solution).toHaveLength(par);
  await page.getByRole("button", { name: /^Hard/ }).click();

  const windows = page.getByRole("grid").getByRole("button");
  await expect(page.getByText(`Par: ${par}`)).toBeVisible();
  await windows.first().focus();
  for (const [index, on] of lights.entries()) {
    await expect(windows.nth(index)).toHaveAttribute(
      "aria-pressed",
      String(on),
    );
  }
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  // The first press by keyboard, from the first window; the rest by tapping.
  const [first, ...rest] = solution;
  for (let row = 0; row < Math.floor(first / 5); row += 1) {
    await page.keyboard.press("ArrowDown");
  }
  for (let column = 0; column < first % 5; column += 1) {
    await page.keyboard.press("ArrowRight");
  }
  await page.keyboard.press("Space");
  for (const index of rest) {
    await windows.nth(index).click();
  }

  await expect(
    page.getByRole("heading", {
      name: `Nice! Solved in ${par} moves, par ${par}`,
    }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Play again" }).click();
  await expect(page.getByText(/^Best on Hard:/)).toContainText(
    `${par} moves, par ${par}`,
  );

  await page.getByRole("link", { name: "History" }).click();
  await expect(
    page
      .getByRole("region", { name: "Today" })
      .getByText("Goodnight Windows · Hard · on par"),
  ).toBeVisible();
  await page.getByRole("link", { name: "Home" }).click();
  await expect(page.getByText(/^Streak: 1\sday$/)).toBeVisible();
});

test("Pixel Picture: solve a fixed puzzle with the keyboard", async ({
  page,
}) => {
  await page.goto("/play");
  await page.getByRole("link", { name: "Play Pixel Picture" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Pixel Picture",
  );
  const { picture } = nextPicture("medium", [], await seedRandom(page));
  await page.getByRole("button", { name: "Medium", exact: true }).click();

  const squares = page.getByRole("grid").getByRole("button");
  await expect(squares).toHaveCount(64);
  await squares.first().focus();
  await page.keyboard.press("x");
  await expect(squares.first()).toHaveAccessibleName(
    "Row 1, column 1, marked empty",
  );
  await page.keyboard.press("x");

  let [row, column] = [0, 0];
  const go = async (steps: number, forward: string, back: string) => {
    for (let step = 0; step < Math.abs(steps); step += 1) {
      await page.keyboard.press(steps > 0 ? forward : back);
    }
  };
  for (const [index, filled] of pictureSquares(picture).entries()) {
    if (filled) {
      await go(Math.floor(index / 8) - row, "ArrowDown", "ArrowUp");
      await go((index % 8) - column, "ArrowRight", "ArrowLeft");
      [row, column] = [Math.floor(index / 8), index % 8];
      await page.keyboard.press("Space");
    }
  }

  await expect(
    page.getByRole("heading", { name: /^Nice! \d+:\d\d with no hints$/ }),
  ).toBeFocused();
  await expect(page.getByRole("figure")).toContainText(picture.title);
});

test("Pixel Picture: drag to fill and to mark", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/play/pixel-picture");
  await page.getByRole("button", { name: "Hard", exact: true }).click();
  const squares = page.getByRole("grid").getByRole("button");
  await expect(squares).toHaveCount(100);
  const states = async (row: number) =>
    (
      await squares.evaluateAll((all) =>
        all.map((one) => one.getAttribute("aria-label")?.split(", ")[2]),
      )
    ).slice(row * 10, row * 10 + 6);
  const middle = async (index: number) => {
    const box = await squares.nth(index).boundingBox();
    return {
      x: (box?.x ?? 0) + (box?.width ?? 0) / 2,
      y: (box?.y ?? 0) + (box?.height ?? 0) / 2,
    };
  };
  /** One quick jump, so the squares in between get no event of their own. */
  const dragMouse = async (from: number, to: number) => {
    const [start, end] = [await middle(from), await middle(to)];
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y);
    await page.mouse.up();
  };
  const filled = Array(5).fill("filled");

  await dragMouse(0, 4);
  expect(await states(0)).toEqual([...filled, "blank"]);
  // Starting on a filled square clears.
  await dragMouse(0, 1);
  expect(await states(0)).toEqual([
    "blank",
    "blank",
    ...filled.slice(2),
    "blank",
  ]);
  // Marking leaves the filled squares alone.
  await page.getByRole("button", { name: "Mark empty" }).click();
  await dragMouse(0, 5);
  expect(await states(0)).toEqual([
    "marked empty",
    "marked empty",
    ...filled.slice(2),
    "marked empty",
  ]);

  if (test.info().project.use.hasTouch) {
    // A real finger: it fills down a column, and must not scroll the page.
    await page.getByRole("button", { name: "Fill", exact: true }).click();
    const touch = await page.context().newCDPSession(page);
    const [start, end] = [await middle(20), await middle(60)];
    for (const [type, points] of [
      ["touchStart", [start]],
      ["touchMove", [{ x: start.x, y: (start.y + end.y) / 2 }]],
      ["touchMove", [end]],
      ["touchEnd", []],
    ] as const) {
      await touch.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: [...points],
      });
    }
    for (const row of [2, 3, 4, 5, 6]) {
      await expect(squares.nth(row * 10)).toHaveAccessibleName(/, filled$/);
    }
    await expect(squares.nth(70)).toHaveAccessibleName(/, blank$/);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    // A tap after it changes one square once.
    await squares.nth(75).tap();
    await expect(squares.nth(75)).toHaveAccessibleName(/, filled$/);
  }
});

test("Daily puzzle: solve 31 December, share it and find it done", async ({
  page,
}) => {
  // A Thursday, so Goodnight Windows, Medium. Shared text ends up on the page.
  await page.clock.setFixedTime(new Date(2026, 11, 31, 12));
  await page.addInitScript(() => {
    navigator.share = async (data) => {
      document.documentElement.dataset.shared = data?.text;
    };
  });
  await page.goto("/");
  await page.getByRole("link", { name: "Play today's puzzle" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Daily puzzle",
  );
  await expect(
    page.getByText("31 Dec · Goodnight Windows · Medium"),
  ).toBeVisible();

  const { lights } = createLightsGame("medium", seededRandom("2026-12-31"));
  const windows = page.getByRole("grid").getByRole("button");
  await expect(windows).toHaveCount(lights.length);
  for (const index of solveLights(lights, 4) ?? []) {
    await windows.nth(index).click();
  }

  await expect(page.getByRole("heading", { name: "Done today" })).toBeFocused();
  await expect(page.getByText("Puzzle streak: 1 day")).toBeVisible();
  await page.getByRole("button", { name: "Share result" }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-shared",
    "Unbored Daily · 31 Dec · Goodnight Windows · solved, on par",
  );

  await page.reload();
  await expect(page.getByRole("heading", { name: "Done today" })).toBeVisible();
  await page.getByRole("link", { name: "Home" }).click();
  const card = page.getByRole("region", { name: "Today's puzzle" });
  await expect(card).toContainText("1-day puzzle streak");
  await expect(card).toContainText("Done today");

  // The next day brings a new puzzle.
  await page.clock.setFixedTime(new Date(2027, 0, 1, 0, 5));
  await page.reload();
  await expect(card).toContainText("Mini Sudoku");
  await expect(card).toContainText("1 Jan");
  await expect(card).toContainText("1-day puzzle streak");
  await expect(card).not.toContainText("Done today");
});

test("phones get a tab bar that fits and never covers the page", async ({
  page,
}) => {
  for (const [width, height] of [
    [360, 740],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    for (const [path, active] of [
      ["/", "Home"],
      ["/pick", "Help me pick"],
      ["/play/tile-slide", "Play"],
      ["/saved", "Saved"],
      ["/history", "History"],
    ]) {
      await page.goto(path);
      const nav = page.getByRole("navigation", { name: "Main" });
      const links = nav.getByRole("link");
      await expect(links).toHaveCount(5);
      for (const link of await links.all()) {
        await expect(link).toBeInViewport({ ratio: 1 });
        const box = await link.boundingBox();
        expect(box?.height).toBeGreaterThanOrEqual(44);
        expect(box?.width).toBeGreaterThanOrEqual(44);
        const clipped = await link.evaluate(
          (element) => element.scrollWidth - element.clientWidth,
        );
        expect(clipped).toBeLessThanOrEqual(0);
      }
      await expect(nav.locator("[aria-current=page]")).toHaveAccessibleName(
        active,
      );

      // At the end of the page, the last line is above the bar.
      await page.evaluate(() =>
        window.scrollTo({
          top: document.documentElement.scrollHeight,
          behavior: "instant",
        }),
      );
      const barTop = (await nav.boundingBox())?.y ?? 0;
      const footer = await page.getByRole("contentinfo").boundingBox();
      expect(barTop).toBeGreaterThan(height / 2);
      expect((footer?.y ?? 0) + (footer?.height ?? 0)).toBeLessThanOrEqual(
        barTop,
      );
    }
  }

  // Larger screens keep the row at the top.
  await page.setViewportSize({ width: 640, height: 740 });
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByText("Help me pick")).toBeVisible();
  expect((await nav.boundingBox())?.y).toBeLessThan(20);
});

test("the whole board is on a phone's screen as soon as it is dealt", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  // A Thursday, so the daily puzzle is Goodnight Windows.
  await page.clock.setFixedTime(new Date(2026, 11, 31, 12));
  for (const [path, level, board] of [
    ["/play/tile-slide", "Restart", "Board, 3 by 3"],
    ["/play/tile-slide", /^Medium/, "Board, 4 by 4"],
    ["/play/mini-sudoku", "Restart", "Sudoku, 4 by 4"],
    ["/play/mini-sudoku", /^6 by 6 Easy/, "Sudoku, 6 by 6"],
    ["/play/memory-match", "Restart", "Memory cards"],
    ["/play/memory-match", /^Hard/, "Memory cards"],
    ["/play/goodnight-windows", /^Hard/, "Windows, 5 by 5"],
    ["/play/word-scramble", /^Hard/, "Letters to use"],
    ["/daily", "Restart", "Windows, 4 by 4"],
  ] as const) {
    await page.goto(path);
    // A new game goes back to the top, wherever the page was.
    await page.evaluate(() =>
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: "instant",
      }),
    );
    await page.getByRole("button", { name: level }).click();
    const name = `${path} ${board}`;
    await expect(page.getByLabel(board), name).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "Restart" })).toBeVisible();

    expect(await page.evaluate(() => window.scrollY), name).toBe(0);
    const box = await page.getByLabel(board).boundingBox();
    const nav = page.getByRole("navigation", { name: "Main" });
    const barTop = (await nav.boundingBox())?.y ?? 0;
    expect((box?.y ?? 0) + (box?.height ?? 0), name).toBeLessThanOrEqual(
      barTop,
    );
  }
});

test("Netlify's badge never covers the tabs, a board or the end of a page", async ({
  page,
}) => {
  test.slow();
  await page.clock.setFixedTime(new Date(2026, 11, 31, 12));
  // Netlify adds the real one, with this id, place and size, on the live site.
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const badge = document.createElement("iframe");
      badge.id = "nl-badge-frame";
      badge.title = "Powered by Netlify";
      badge.style.cssText =
        "position:fixed;bottom:0;right:0;border:0;width:197px;height:64px;z-index:2147483645";
      document.body.append(badge);
    });
  });
  const boxOf = async (target: Locator) => {
    const box = await target.boundingBox();
    if (box === null) {
      throw new Error("not on the screen");
    }
    return { top: box.y, bottom: box.y + box.height };
  };
  const badge = page.locator("#nl-badge-frame");
  const nav = page.getByRole("navigation", { name: "Main" });

  await page.setViewportSize({ width: 360, height: 740 });
  for (const [path, level, lowest] of [
    ["/play/tile-slide", /^Medium/, "Board, 4 by 4"],
    ["/play/mini-sudoku", /^4 by 4 Easy/, "Numbers"],
    ["/play/mini-sudoku", /^6 by 6 Easy/, "Numbers"],
    ["/play/memory-match", /^Easy/, "Memory cards"],
    ["/play/goodnight-windows", /^Hard/, "Windows, 5 by 5"],
    ["/play/word-scramble", /^Hard/, "Letters to use"],
  ] as const) {
    await page.goto(path);
    await page.getByRole("button", { name: level }).click();
    const board = page.getByLabel(lowest, { exact: true });
    await expect(board).toBeInViewport({ ratio: 1 });
    expect((await boxOf(board)).bottom, `${path} ${lowest}`).toBeLessThan(
      (await boxOf(nav)).top,
    );
  }

  for (const [width, height] of [
    [360, 740],
    [320, 568],
    [768, 900],
  ]) {
    await page.setViewportSize({ width, height });
    for (const path of ["/", "/pick", "/history", "/unwind"]) {
      const name = `${path} at ${width}px`;
      await page.goto(path);
      await expect(badge).toBeVisible();
      expect((await boxOf(nav)).bottom, name).toBeLessThanOrEqual(
        (await boxOf(badge)).top,
      );
      if (path === "/unwind") {
        const sound = page.getByRole("button", { name: "Turn sound on" });
        const free = width < 640 ? await boxOf(nav) : { top: height };
        expect((await boxOf(sound)).bottom, name).toBeLessThan(free.top);
        continue;
      }
      await page.evaluate(() =>
        window.scrollTo({
          top: document.documentElement.scrollHeight,
          behavior: "instant",
        }),
      );
      const end = await boxOf(page.getByRole("contentinfo"));
      const free = width < 640 ? await boxOf(nav) : await boxOf(badge);
      expect(end.bottom, name).toBeLessThanOrEqual(free.top);
    }
  }
});

test("the play hub shows today's puzzle and three games, without gaps", async ({
  page,
  isMobile,
}) => {
  // The page moves while it appears, which would change what is measured.
  await page.emulateMedia({ reducedMotion: "reduce" });
  // The longest game name, with a streak: the most the first card can hold.
  await page.clock.setFixedTime(new Date(2026, 11, 31, 12));
  await page.addInitScript(() => {
    const play = {
      game: "tileSlide",
      level: "easy",
      result: { moves: 30, timeMs: 60_000 },
    };
    localStorage.setItem(
      "unbored:v1:daily",
      JSON.stringify({ completed: { "2026-12-30": play } }),
    );
  });
  /** Today's puzzle and the games that are whole above this height. */
  const wholeCards = async (end: number) => {
    const cards = [
      page.getByRole("region", { name: "Today's puzzle" }),
      ...(await page.getByRole("main").getByRole("listitem").all()),
    ];
    const boxes = await Promise.all(cards.map((card) => card.boundingBox()));
    return boxes.filter((box) => box && box.y + box.height <= end).length;
  };
  for (const [width, height] of [
    [360, 740],
    [640, 900],
    [768, 1024],
    [1023, 900],
    [1024, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    if (width < 640 && !isMobile) {
      // A desktop window keeps 15px free for its scrollbar; phones do not.
      continue;
    }
    const where = `${width}px`;
    await page.setViewportSize({ width, height });
    await page.goto("/play");
    const daily = page.getByRole("link", { name: "Play today's puzzle" });
    await expect(daily, where).toBeInViewport({ ratio: 1 });
    const region = page.getByRole("region", { name: "Today's puzzle" });
    await expect(region.getByText(/^1\sday$/), where).toBeVisible();
    const cards = page.getByRole("main").getByRole("listitem");
    await expect(cards).toHaveCount(6);

    const nav = page.getByRole("navigation", { name: "Main" });
    const end = width < 640 ? ((await nav.boundingBox())?.y ?? 0) : height;
    const boxes = await Promise.all(
      [
        page.getByRole("region", { name: "Today's puzzle" }),
        ...(await cards.all()),
      ].map(async (card) => {
        const box = await card.boundingBox();
        return box ?? { x: 0, y: 0, width: 0, height: 0 };
      }),
    );
    if ([360, 768, 1440].includes(width)) {
      // On a phone that is all of them.
      expect(await wholeCards(end), where).toBeGreaterThanOrEqual(
        width < 640 ? 7 : 4,
      );
    }
    // Every part of a box belongs to its link, and tilts with it.
    const link = cards.first().getByRole("link");
    expect(await link.boundingBox()).toEqual(
      await link.locator("..").boundingBox(),
    );

    if (width >= 1024) {
      // The daily card is as wide as the three columns of games below it.
      const [feature, ...games] = boxes;
      expect(new Set(games.map((box) => box.x)).size, where).toBe(3);
      expect(new Set(games.map((box) => box.y)).size, where).toBe(2);
      expect(games[0].x, where).toBe(feature.x);
      expect(games[2].x + games[2].width, where).toBeCloseTo(
        feature.x + feature.width,
        0,
      );
      continue;
    }

    // With the gaps between them, the filters and cards fill the whole grid.
    const filters = await page
      .getByRole("group", { name: "Show" })
      .boundingBox();
    boxes.push(filters ?? { x: 0, y: 0, width: 0, height: 0 });
    const gap = width < 640 ? 10 : 20;
    const right = Math.max(...boxes.map((box) => box.x + box.width));
    const bottom = Math.max(...boxes.map((box) => box.y + box.height));
    const grid = (right - boxes[0].x + gap) * (bottom - boxes[0].y + gap);
    const filled = boxes.reduce(
      (sum, box) => sum + (box.width + gap) * (box.height + gap),
      0,
    );
    expect(filled / grid, where).toBeCloseTo(1, 2);
  }

  // Once it is done, the ticket has more to say in the same room.
  if (isMobile) {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.addInitScript(() => {
      const play = {
        game: "goodnightWindows",
        level: "medium",
        result: { moves: 7, par: 6, hints: 0, timeMs: 83_000 },
      };
      localStorage.setItem(
        "unbored:v1:daily",
        JSON.stringify({
          completed: { "2026-12-30": play, "2026-12-31": play },
        }),
      );
    });
    await page.goto("/play");
    await expect(page.getByText("Done today")).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Main" });
    const end = (await nav.boundingBox())?.y ?? 0;
    expect(await wholeCards(end)).toBe(7);
  }
});

test("games can be filtered, and favourites stay after a reload", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/play");
  const cards = page.getByRole("main").getByRole("listitem");
  const show = (label: string) =>
    page.locator("label").filter({ hasText: label }).click();

  // The heart is on top of the link that covers the box.
  await page.getByRole("button", { name: "Favourite Mini Sudoku" }).click();
  await expect(page).toHaveURL(/\/play$/);
  await show("Words");
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText("Word Scramble");

  await page.reload();
  await expect(cards).toHaveCount(6);
  await show("Favourites");
  await expect(cards).toHaveCount(1);
  await cards.getByRole("link", { name: "Play Mini Sudoku" }).click();
  await expect(page).toHaveURL(/\/play\/mini-sudoku$/);
});

test("on a phone the filters are one row that scrolls sideways", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "only for touch screens");
  // The page moves while it appears, which would change what is measured.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/play");
  const boxOf = (name: string) =>
    page.locator("label").filter({ hasText: name }).boundingBox();
  const first = await boxOf("All games");
  expect((await boxOf("Favourites"))?.y).toBe(first?.y);

  // The keyboard reaches the last one too, and the page itself never moves.
  await page.getByRole("radio", { name: "All games" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("radio", { name: "Favourites" })).toBeChecked();
  await expect(
    page.locator("label").filter({ hasText: "Favourites" }),
  ).toBeInViewport({ ratio: 0.95 });
  expect(await page.evaluate(() => window.scrollX)).toBe(0);
});

test("the header stays in the same place on every page", async ({
  baseURL,
}) => {
  // Headless browsers hide scrollbars, which can move a page. Show them here.
  const browser = await chromium.launch({
    ignoreDefaultArgs: ["--hide-scrollbars"],
  });
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 1440, height: 900 },
  });
  const places: Record<string, unknown> = {};
  for (const path of APP_SHELL_URLS) {
    await page.goto(path);
    const header = page.getByRole("banner");
    const logo = await header.getByText("Unbored").boundingBox();
    const nav = await header.getByRole("navigation").boundingBox();
    places[path] = { logo: logo?.x, nav: nav?.x };
  }
  await browser.close();
  expect(places["/"]).toEqual({
    logo: expect.any(Number),
    nav: expect.any(Number),
  });
  expect(places).toEqual(
    Object.fromEntries(APP_SHELL_URLS.map((path) => [path, places["/"]])),
  );
});

test("no page scrolls sideways", async ({ page }) => {
  for (const path of [
    "/",
    "/pick",
    "/saved",
    "/history",
    "/unwind",
    "/play",
    "/daily",
    "/play/memory-match",
    "/play/tile-slide",
    "/play/word-scramble",
    "/play/mini-sudoku",
    "/play/goodnight-windows",
    "/play/pixel-picture",
    "/settings",
  ]) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test("a reload goes on with the same game", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  const press = (name: string | RegExp) =>
    page.getByRole("main").getByRole("button", { name }).first().click();
  /** The level, counts and every piece, and the time apart. */
  const read = () =>
    page.getByRole("main").evaluate((main) => {
      const [time, ...counts] = [...main.querySelectorAll("dd")].map(
        (count) => count.textContent ?? "",
      );
      const [minutes, seconds] = time.split(":").map(Number);
      const pieces = [...main.querySelectorAll("button")].map(
        (button) =>
          `${button.getAttribute("aria-label") ?? button.textContent} ${button.getAttribute("aria-pressed")}`,
      );
      return { seconds: minutes * 60 + seconds, board: [counts, pieces] };
    });

  const games: [path: string, ...presses: (string | RegExp)[]][] = [
    ["/play/memory-match", /^Medium/, /^Card 1,/],
    ["/play/word-scramble", /^Hard/, "Skip", /^Reveal next letter/],
    ["/play/tile-slide", /can move$/, /can move$/, /can move$/],
    ["/play/mini-sudoku", /^6 by 6 Easy/, "Hint", "Hint"],
    ["/play/goodnight-windows", /^Medium/, /^Row 2, column 2,/, "Hint"],
    ["/play/pixel-picture", /^Hard/, "Hint", /^Row 1, column 1,/],
    // Whatever today's game is, one of these is a move in it.
    ["/daily", /^(Hint|Reveal next letter|Card 1,.*|Tile .* can move)/],
  ];
  for (const [path, ...presses] of games) {
    await page.goto(path);
    for (const name of presses) {
      await press(name);
    }
    // Not one exact second: a busy computer can miss it.
    await expect(page.getByText(/^0:0[1-9]$/), path).toBeVisible();
    const before = await read();
    await page.reload();
    await expect(page.getByRole("button", { name: "Restart" })).toBeVisible();
    await expect
      .poll(async () => (await read()).board, path)
      .toEqual(before.board);
    const { seconds } = await read();
    expect(seconds, path).toBeGreaterThanOrEqual(before.seconds);
    expect(seconds, path).toBeLessThanOrEqual(before.seconds + 2);
  }
});

test("a game can be gone on with from Home, or removed for good", async ({
  page,
}) => {
  await page.goto("/play/tile-slide");
  const movable = page.getByRole("button", { name: /can move$/ });
  await movable.first().click();
  const moves = page.getByText("Moves", { exact: true }).locator("..");
  await expect(moves).toContainText("1");

  await page.getByRole("link", { name: "Home" }).first().click();
  const row = page.getByRole("region", { name: "Pick up where you left off" });
  await expect(row.getByRole("button", { name: /^Mark / })).toHaveCount(0);

  // Pressing the card goes on with the game.
  await row.getByRole("link", { name: /Tile Slide/ }).click();
  await expect(page).toHaveURL("/play/tile-slide");
  await expect(moves).toContainText("1");
  await page.getByRole("link", { name: "Home" }).first().click();

  await row.getByRole("button", { name: "Remove Tile Slide" }).click();
  await page.getByRole("button", { name: "Yes, remove it" }).click();
  await expect(row).toHaveCount(0);

  await page.getByRole("link", { name: "Play", exact: true }).first().click();
  await page.getByRole("link", { name: "Play Tile Slide" }).click();
  await expect(moves).toContainText("0");
});

test("numbers and their words stay on one line", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "unbored:v1:games",
      '{"goodnightWindows":{"easy":{"moves":15,"par":5,"hints":2,"timeMs":7000}}}',
    );
  });
  await page.goto("/play/goodnight-windows");
  const best = page.getByText(/^Best on Easy:/);
  await expect(best).toHaveText(
    "Best on Easy: 15 moves, par 5, in 0:07 with 2 hints",
  );
  // Whatever the width, no line may end inside one of these.
  const broken = await best.evaluate((element) => {
    const found = new Set<string>();
    for (let width = 90; width <= 420; width += 2) {
      element.style.width = `${width}px`;
      const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      while (text.nextNode()) {
        const node = text.currentNode as Text;
        for (const { 0: pair, index } of node.data.matchAll(
          /\d+\smoves|par\s\d+|\d:\d\d|\d+\shints/g,
        )) {
          const range = document.createRange();
          range.setStart(node, index);
          range.setEnd(node, index + pair.length);
          if (
            new Set([...range.getClientRects()].map(({ top }) => top)).size > 1
          ) {
            found.add(pair);
          }
        }
      }
    }
    return [...found];
  });
  expect(broken).toEqual([]);
});

test("Home and Play show today's puzzle on the same card", async ({
  page,
  isMobile,
}) => {
  await page.clock.setFixedTime(new Date(2026, 11, 31, 12));
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/", "/play"]) {
    await page.goto(path);
    const card = page.getByRole("region", { name: "Today's puzzle" });
    await expect(card.getByText("Goodnight Windows"), path).toBeVisible();
    await expect(card, path).toContainText("Medium");
    await expect(card, path).toContainText("31 Dec");
    // The ticket on Play has no room for the picture on a phone.
    if (path === "/" || !isMobile) {
      await expect(card.locator("svg").first(), path).toBeVisible();
    }
    await expect(card.getByRole("link"), path).toHaveText(
      "Play today's puzzle",
    );
  }
  await expect(page.getByText(/\b(Normal|Harder)\b/)).toHaveCount(0);
});

test("questions scroll under a solid strip behind Pick for me", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "the button is only sticky on phones");
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const height of [667, 740]) {
    await page.setViewportSize({ width: 360, height });
    await page.goto("/pick");
    const button = page.getByRole("button", { name: "Pick for me" });
    await expect(button).toBeInViewport({ ratio: 1 });

    // Beside and under the order there is only the strip.
    const strip = await button.evaluate((element) => {
      const parent = element.closest("[data-strip]")!;
      const { left, right, top, bottom } = parent.getBoundingClientRect();
      const nav = document.querySelector("header")!.getBoundingClientRect();
      return {
        wide: left <= 0 && right >= document.documentElement.clientWidth,
        gap: Math.abs(nav.top - bottom),
        solid:
          getComputedStyle(parent).backgroundColor ===
          getComputedStyle(document.documentElement).backgroundColor,
        onTop: [
          [2, top + 1],
          [2, bottom - 2],
          [right - 2, bottom - 2],
        ].every(([x, y]) => document.elementFromPoint(x, y) === parent),
      };
    });
    expect(strip).toMatchObject({ wide: true, solid: true, onTop: true });
    expect(strip.gap).toBeLessThanOrEqual(1);

    // At the end, the strip covers no part of the last question.
    await page.evaluate(() =>
      window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
    );
    const last = page.getByRole("group", { name: "What is your budget?" });
    await expect(last).toBeInViewport({ ratio: 1 });
    const question = await last.boundingBox();
    const parent = await page.locator("[data-strip]").boundingBox();
    expect(question!.y + question!.height).toBeLessThanOrEqual(parent!.y);
  }
});

test("everything on Home, Play and Pick is above the tab bar on a phone", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "only for phones");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.setFixedTime(new Date(2026, 11, 31, 12));
  await page.setViewportSize({ width: 360, height: 740 });

  // Something to pick up, and a streak in both places.
  await page.goto("/play/mini-sudoku");
  await page.getByRole("button", { name: "Hint", exact: true }).click();
  await page.evaluate(() => {
    const play = {
      game: "miniSudoku",
      level: "4-easy",
      result: { hints: 0, timeMs: 60_000 },
    };
    const entry = (day: number) => ({
      id: `day-${day}`,
      activityId: "learn-a-folk-dance",
      completedAt: new Date(2026, 11, day, 9).toISOString(),
      minutesSpent: 15,
      finishedEarly: false,
    });
    localStorage.setItem(
      "unbored:v1:daily",
      JSON.stringify({ completed: { "2026-12-29": play, "2026-12-30": play } }),
    );
    localStorage.setItem(
      "unbored:v1:history",
      JSON.stringify([entry(29), entry(30), entry(31)]),
    );
    localStorage.setItem("unbored:v1:saved", '["learn-a-folk-dance"]');
    // The longest badges on Play.
    localStorage.setItem(
      "unbored:v1:games",
      JSON.stringify({
        memory: { easy: { moves: 118, timeMs: 42_000 } },
        wordScramble: { hard: { solved: 10, hints: 0, timeMs: 185_000 } },
        goodnightWindows: {
          hard: { moves: 19, par: 8, hints: 0, timeMs: 83_000 },
        },
      }),
    );
  });

  for (const height of [740, 844]) {
    await page.setViewportSize({ width: height === 740 ? 360 : 390, height });
    for (const [path, last] of [
      ["/", page.getByRole("region", { name: "Streak card" })],
      ["/play", page.getByRole("listitem").last()],
      ["/pick", page.getByRole("button", { name: "Pick for me" })],
    ] as const) {
      await page.goto(path);
      const where = `${path} at ${height}px`;
      await expect(last, where).toBeVisible();
      if (path === "/") {
        await expect(page.getByText(/^\d+% · /), where).toBeVisible();
      }
      const { bottom, nav } = await page.evaluate(() => {
        const parts = document.querySelectorAll(
          "main section, main fieldset, main li, main button, main a",
        );
        return {
          bottom: Math.max(
            ...[...parts]
              .filter((part) => part.checkVisibility())
              .map((part) => part.getBoundingClientRect())
              // The place for an activity on Pick is empty at first.
              .filter((box) => box.height > 0)
              .map((box) => box.bottom),
          ),
          nav: document
            .querySelector("header.site-nav")!
            .getBoundingClientRect().top,
        };
      });
      expect(bottom, where).toBeLessThanOrEqual(nav);
      if (path === "/play") {
        await expect(page.getByText(/^Best\s\+11\sover\spar$/)).toBeVisible();
      }
      if (path === "/pick") {
        const budget = page.getByRole("group", { name: /budget/ });
        // The panel's hard shadow is 3px. The longest order is the hardest.
        const expectBudgetInView = async () => {
          const strip = await page.locator("[data-strip]").boundingBox();
          const box = await budget.boundingBox();
          expect(box!.y + box!.height + 3, where).toBeLessThanOrEqual(strip!.y);
        };
        await expectBudgetInView();
        for (const name of [
          "Adventurous",
          "120 min",
          "With people",
          "Low cost",
        ]) {
          await page.locator("label").getByText(name, { exact: true }).click();
          await expect(page.getByRole("radio", { name })).toBeChecked();
        }
        await page.evaluate(() => scrollTo(0, 0));
        await expectBudgetInView();
      }
    }
  }
});
