import { expect, test, type Page } from "@playwright/test";

import { measureControls, type Measured } from "./measure";

/** WCAG 1.4.11: controls and focus rings against what is around them. */
const MIN_CONTRAST = 3;
const MIN_TARGET = 44;

const DAILY = JSON.stringify({
  completed: {
    "2026-12-31": {
      game: "goodnightWindows",
      level: "medium",
      result: { moves: 7, par: 6, hints: 0, timeMs: 83_000 },
    },
  },
});

const HISTORY = JSON.stringify([
  {
    id: "one",
    activityId: "word-scramble",
    completedAt: "2026-12-31T08:00:00.000Z",
    minutesSpent: 5,
    finishedEarly: false,
    play: {
      game: "wordScramble",
      level: "medium",
      result: { solved: 10, hints: 3, timeMs: 300_000 },
    },
  },
  {
    id: "two",
    activityId: "learn-a-folk-dance",
    completedAt: "2026-12-30T08:00:00.000Z",
    minutesSpent: 120,
    finishedEarly: true,
  },
]);

/** A page, and the buttons to press there to reach what is checked. */
type View = readonly [path: string, ...press: RegExp[]];

const VIEWS: readonly View[] = [
  ["/"],
  ["/", /^Surprise me/],
  ["/", /^Surprise me/, /^Let's do it/],
  ["/pick"],
  ["/pick?mood=tired&time=15&social=alone&budget=free"],
  ["/play"],
  ["/play", /^Favourite Memory Match/],
  ["/play/mini-sudoku"],
  ["/play/mini-sudoku", /^6 by 6 Easy/],
  ["/play/tile-slide"],
  // A game in progress, so another level asks first.
  ["/play/tile-slide", /can move$/, /^Medium/],
  ["/play/memory-match", /^Hard/],
  ["/play/goodnight-windows", /^Hard/],
  ["/play/word-scramble", /^Hard/],
  ["/play/pixel-picture", /^Hard/, /^Show mistakes/, /^Row 1, column 1,/],
  ["/daily"],
  ["/saved"],
  ["/history"],
  ["/history", /^Clear history/],
  ["/unwind"],
  ["/settings"],
  ["/settings", /^Delete all my Unbored data/],
  ["/no-such-page"],
];

/** Gives every run the same day, saved data and random picks. */
async function prepare(page: Page) {
  await page.clock.setFixedTime(new Date(2026, 11, 31, 12));
  await page.addInitScript(
    ([daily, history]) => {
      // The first activity, which is not a game.
      Math.random = () => 0.003;
      // Auto, so that a test can choose the theme with `colorScheme`.
      localStorage.setItem("unbored:v1:settings", '{"theme":"device"}');
      // Every view starts a game of its own.
      localStorage.removeItem("unbored:v1:current-games");
      localStorage.setItem("unbored:v1:daily", daily);
      localStorage.setItem("unbored:v1:history", history);
      localStorage.setItem("unbored:v1:saved", '["learn-a-folk-dance"]');
      localStorage.setItem(
        "unbored:v1:games",
        JSON.stringify({
          goodnightWindows: {
            hard: { moves: 19, par: 8, hints: 0, timeMs: 83_000 },
          },
        }),
      );
    },
    [DAILY, HISTORY],
  );
}

async function open(page: Page, [path, ...press]: View) {
  await page.goto(path);
  // A game's page holds the board's place until the first game is there.
  await expect(page.locator(".game-board[aria-hidden]")).toHaveCount(0);
  for (const name of press) {
    await page.getByRole("button", { name }).first().click();
  }
}

const answersNamed = (page: Page, name: string) =>
  page.locator("label").filter({ hasText: name });

const describeView = ([path, ...press]: View) =>
  [path, ...press.map((name) => name.source)].join(" > ");

for (const colorScheme of ["light", "dark"] as const) {
  test(`buttons and focus rings stand out in the ${colorScheme} theme`, async ({
    page,
  }) => {
    test.slow();
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await prepare(page);

    const isRingClear = ({ ring, bestBand, bands }: Measured) =>
      ring >= MIN_CONTRAST ||
      // A two-tone ring shows on anything one of its bands stands out from.
      (bestBand >= MIN_CONTRAST && bands >= MIN_CONTRAST);

    const problems: string[] = [];
    for (const view of VIEWS) {
      await open(page, view);
      // An open dialog is the only thing that can be used.
      const hasDialog = (await page.getByRole("dialog").count()) > 0;
      const scope = hasDialog ? "[role=dialog] " : "";
      const all = await measureControls(
        page,
        `${scope}:is(a[href], button, input, summary)`,
      );
      expect(all.length, describeView(view)).toBeGreaterThan(1);
      problems.push(
        ...all
          .filter((control) => !isRingClear(control))
          .map(
            ({ name, ring }) =>
              `${describeView(view)}: ring of "${name}" ${ring.toFixed(2)}`,
          ),
      );
      const secondary = await measureControls(
        page,
        `${scope}:is(a, button).border.bg-chip`,
      );
      problems.push(
        ...secondary
          .filter(({ edge, border }) => border > 1 && edge < MIN_CONTRAST)
          .map(
            ({ name, edge }) =>
              `${describeView(view)}: edge of "${name}" ${edge.toFixed(2)}`,
          ),
      );
    }
    expect(problems).toEqual([]);
  });
}

for (const colorScheme of ["light", "dark"] as const) {
  test(`selected answers show a check and a clear edge in the ${colorScheme} theme`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await prepare(page);

    for (const path of [
      "/pick",
      "/pick?mood=tired&time=15&social=alone&budget=free",
    ]) {
      await page.goto(path);
      const answers = page.locator("label:has(input[type=radio])");
      const chosen = answers.filter({ has: page.locator(":checked") });
      // One for each question, and no checks on the other answers.
      await expect(chosen).toHaveCount(4);
      await expect(
        chosen.locator("[data-check]").filter({ visible: true }),
      ).toHaveCount(4);
      await expect(
        answers.locator("[data-check]").filter({ visible: true }),
      ).toHaveCount(4);

      const measured = await measureControls(page, "input[type=radio]:checked");
      expect(measured).toHaveLength(4);
      for (const { name, border } of measured) {
        expect(border, `border of "${name}"`).toBeGreaterThanOrEqual(
          MIN_CONTRAST,
        );
      }
      const widths = await chosen
        .locator("input + span")
        .evaluateAll((chips) =>
          chips.map((chip) =>
            parseFloat(getComputedStyle(chip).borderTopWidth),
          ),
        );
      // 2.5px, which browsers round down to whole pixels of the screen.
      expect(Math.min(...widths)).toBeGreaterThanOrEqual(2);
    }

    // The check follows the choice.
    await page.getByText("Lonely", { exact: true }).click();
    const lonely = answersNamed(page, "Lonely");
    await expect(lonely.locator("[data-check]")).toBeVisible();
    await expect(
      answersNamed(page, "Tired").locator("[data-check]"),
    ).toBeHidden();
  });
}

test("an address without a page says so in the chosen theme, with a way back", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() =>
    localStorage.setItem("unbored:v1:settings", '{"theme":"dark"}'),
  );
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page).toHaveTitle("Page not found | Unbored");
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText("Page not found");
  // The dark theme's text, although the device is light.
  await expect(heading).toHaveCSS("color", "rgb(243, 246, 241)");

  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  const main = page.getByRole("main");
  await expect(main).toBeFocused();
  await main.getByRole("link", { name: "Back to home" }).click();
  await expect(page).toHaveURL("/");
});

test("at 320px, which is 400% zoom, nothing scrolls sideways or is cut off", async ({
  page,
}) => {
  test.slow();
  await page.setViewportSize({ width: 320, height: 256 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await prepare(page);

  for (const view of VIEWS) {
    await open(page, view);
    const { sideways, cut } = await page.evaluate(() => {
      const width = document.documentElement.clientWidth;
      const problems = new Set<string>();
      /** Clipped to nothing at this width, as `max-sm:sr-only` does. */
      const isForScreenReaders = (element: Element | null): boolean =>
        element !== null &&
        (getComputedStyle(element).clipPath === "inset(50%)" ||
          isForScreenReaders(element.parentElement));
      const texts = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
      );
      while (texts.nextNode()) {
        const parent = texts.currentNode.parentElement;
        const text = texts.currentNode.textContent?.trim();
        if (
          !text ||
          !parent?.checkVisibility() ||
          // Text for screen readers, and the skip link, are hidden on purpose.
          parent.closest(".sr-only, [href='#main']") ||
          isForScreenReaders(parent)
        ) {
          continue;
        }
        const range = document.createRange();
        range.selectNodeContents(texts.currentNode);
        const box = range.getBoundingClientRect();
        if (box.left < -0.5 || box.right > width + 0.5) {
          problems.add(`off the screen: ${text}`);
        }
        for (
          let around: Element | null = parent;
          around && around !== document.body;
          around = around.parentElement
        ) {
          const { overflowX, overflowY } = getComputedStyle(around);
          if (overflowX === "visible") {
            continue;
          }
          // Whether its controls can be scrolled to is checked below.
          const scrolls = overflowY === "auto" || overflowY === "scroll";
          const frame = around.getBoundingClientRect();
          if (
            box.left < frame.left - 0.5 ||
            box.right > frame.right + 0.5 ||
            (!scrolls &&
              (box.top < frame.top - 0.5 || box.bottom > frame.bottom + 0.5))
          ) {
            problems.add(`cut off: ${text}`);
          }
        }
      }
      const dialog = document.querySelector("[role=dialog]");
      for (const control of (dialog ?? document).querySelectorAll(
        "a, button, summary",
      )) {
        control.scrollIntoView({ block: "center", behavior: "instant" });
        const box = control.getBoundingClientRect();
        if (!control.checkVisibility() || control.matches("[href='#main']")) {
          continue;
        }
        const name = control.getAttribute("aria-label") ?? control.textContent;
        if (box.left < -0.5 || box.right > width + 0.5) {
          problems.add(`off the screen: ${name}`);
        }
        if (box.top < -0.5 || box.bottom > window.innerHeight + 0.5) {
          problems.add(`cannot be scrolled to: ${name}`);
        }
        if (control.scrollWidth > control.clientWidth + 1) {
          problems.add(`too small for its text: ${name}`);
        }
      }
      return {
        sideways: document.documentElement.scrollWidth - width,
        cut: [...problems],
      };
    });
    expect(cut, describeView(view)).toEqual([]);
    expect(sideways, describeView(view)).toBeLessThanOrEqual(0);
  }
});

test("buttons and links are big enough to tap on a phone", async ({
  page,
  isMobile,
}) => {
  // A desktop window keeps 15px free for its scrollbar, which phones do not.
  test.skip(!isMobile, "only for phones");
  test.slow();
  await page.setViewportSize({ width: 360, height: 740 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await prepare(page);

  // Words of 7 and 8 letters do not fit in one row at 44px each. Their tiles
  // stay 48px tall and well above the 24px that WCAG 2.2 AA asks for.
  const isLetter = (name: string) => /^Letter [A-Z]/.test(name);
  const minLetterWidth = 34;
  // Nor do 10 squares and their clues. Dragging fills several at once, and
  // every square can be reached with the arrow keys.
  const isSquare = (name: string) =>
    /, (blank|filled|marked empty)(, hint)?(, mistake)?$/.test(name);
  const minSquare = 24;

  const small: string[] = [];
  for (const view of VIEWS) {
    await open(page, view);
    const found = await page.evaluate(() => {
      const controls = document.querySelectorAll<HTMLElement>(
        "a[href], button, summary, label",
      );
      return [...controls]
        .filter((control) => control.checkVisibility())
        .map((control) => {
          const { width, height } = control.getBoundingClientRect();
          const name = control.getAttribute("aria-label") ?? control.innerText;
          return { name, width, height };
        });
    });
    small.push(
      ...found
        .filter(
          ({ name, width, height }) =>
            height < (isSquare(name) ? minSquare : MIN_TARGET) ||
            width <
              (isSquare(name)
                ? minSquare
                : isLetter(name)
                  ? minLetterWidth
                  : MIN_TARGET),
        )
        .map(
          ({ name, width, height }) =>
            `${describeView(view)}: "${name}" ${width.toFixed(1)} x ${height.toFixed(1)}`,
        ),
    );
  }
  expect(small).toEqual([]);
});
