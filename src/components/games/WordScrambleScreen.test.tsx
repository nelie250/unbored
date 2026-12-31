import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { WordScrambleScreen } from "@/components/games/WordScrambleScreen";
import { createWordScrambleGame } from "@/lib/games/word-scramble";
import { GAMES_KEY, readGameRecords, readHistory } from "@/lib/storage";

const button = (name: RegExp | string) => screen.getByRole("button", { name });
const rack = () =>
  within(screen.getByRole("group", { name: "Letters to use" }));
const answer = () => screen.getByRole("group", { name: /^Your answer/ });
const placed = () =>
  within(answer())
    .queryAllByRole("button")
    .map((tile) => tile.textContent)
    .join("");
const status = () => screen.getByRole("status");
const heading = (name: string) => screen.getByRole("heading", { name });

/** The round that Math.random = 0 gives. */
const { words } = createWordScrambleGame("easy", () => 0);

function press(key: string, target: Element = document.activeElement!) {
  return fireEvent.keyDown(target, { key });
}

function typeWord(word: string) {
  for (const letter of word) {
    press(letter);
  }
}

function start() {
  render(<WordScrambleScreen />);
  fireEvent.click(button(/^Easy/));
}

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

/** Solves this many words, skips the rest and waits for the finish. */
function playRound(solved: number) {
  words.forEach((word, index) => {
    if (index < solved) {
      typeWord(word);
      press("Enter");
    } else {
      fireEvent.click(button("Skip"));
    }
  });
  wait(800);
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(0);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("WordScrambleScreen", () => {
  it("deals a word without taking focus", () => {
    start();
    expect(heading("Word 1 of 10")).toBeInTheDocument();
    expect(document.body).toHaveFocus();
    expect(rack().getAllByRole("button")).toHaveLength(words[0].length);
    expect(status()).toHaveTextContent(`0 of ${words[0].length} letters`);
  });

  it("places letters by tapping and typing, and takes them back", () => {
    start();
    const [first] = rack().getAllByRole("button");
    const letter = first.textContent!;
    expect(first).toHaveAccessibleName(`Letter ${letter.toUpperCase()}`);
    first.focus();
    fireEvent.click(first);
    expect(first).toHaveFocus();
    expect(first).toHaveAccessibleName(/, used$/);
    expect(placed()).toBe(letter);
    expect(status()).toHaveTextContent(`1 of ${words[0].length} letters`);

    // Taking it back removes that button, so focus goes to its tile.
    const [tile] = within(answer()).getAllByRole("button");
    tile.focus();
    fireEvent.click(tile);
    expect(placed()).toBe("");
    expect(first).toHaveFocus();

    press(letter.toUpperCase());
    expect(placed()).toBe(letter);
    press("Backspace");
    expect(placed()).toBe("");
  });

  it("leaves browser shortcuts alone", () => {
    start();
    fireEvent.keyDown(document.body, { key: words[0][0], ctrlKey: true });
    expect(placed()).toBe("");
  });

  it("ignores typing while it asks about a new game", () => {
    start();
    press(words[0][0]);
    fireEvent.click(button("Hard"));
    press(words[0][1], button("Keep playing"));
    expect(placed()).toBe(words[0][0]);
  });

  it("says when letters are missing or the order is wrong", () => {
    start();
    press("Enter");
    expect(
      screen.getByText(`Use all ${words[0].length} letters first.`),
    ).toBeInTheDocument();
    typeWord([...words[0]].reverse().join(""));
    expect(screen.queryByText(/letters first/)).not.toBeInTheDocument();
    press("Enter");
    const wrong = screen.getByText("Not quite. Try another order.");
    expect(wrong.parentElement).toHaveAttribute("aria-live", "polite");
    expect(answer()).toHaveAttribute("data-shake", "1");
    press("Enter");
    expect(answer()).toHaveAttribute("data-shake", "0");
    press("Backspace");
    expect(screen.queryByText(/Not quite/)).not.toBeInTheDocument();
  });

  it("checks with Enter from a used letter, but not from a free one", () => {
    start();
    const free = rack().getAllByRole("button")[0];
    // Not prevented, so the browser presses the button.
    expect(press("Enter", free)).toBe(true);
    typeWord(words[0]);
    free.focus();
    expect(press("Enter")).toBe(false);
    expect(
      screen.getByText(`Correct! The word was “${words[0]}”.`),
    ).toBeInTheDocument();
    expect(heading("Word 2 of 10")).toHaveFocus();
  });

  it("reveals at most two letters, and shuffles", () => {
    start();
    const reveal = button("Reveal next letter (2 left)");
    fireEvent.click(reveal);
    expect(
      screen.getByText(`Letter 1 is ${words[0][0].toUpperCase()}.`),
    ).toBeInTheDocument();
    fireEvent.click(reveal);
    expect(placed()).toBe(words[0].slice(0, 2));
    expect(reveal).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(reveal);
    expect(
      screen.getByText("No hints left for this word."),
    ).toBeInTheDocument();
    expect(placed()).toBe(words[0].slice(0, 2));
    fireEvent.click(button("Shuffle again"));
    expect(screen.getByText("Shuffled.")).toBeInTheDocument();
  });

  it("finishes, saves the best next to older data, and plays again", () => {
    localStorage.setItem(
      GAMES_KEY,
      '{"memory":{"easy":{"moves":9,"timeMs":1000}}}',
    );
    start();
    // Looking is free: the clock starts with the first letter or button.
    wait(30_000);
    expect(screen.getByText("0:00")).toBeInTheDocument();
    fireEvent.click(button("Skip"));
    wait(61_000);
    expect(
      screen.getByText(`Skipped. The word was “${words[0]}”.`),
    ).toBeInTheDocument();
    for (const word of words.slice(1)) {
      typeWord(word);
      press("Enter");
    }
    expect(screen.getByText(/Round over\.$/)).toBeInTheDocument();
    wait(800);
    expect(
      heading("Nice! 9\u00a0of\u00a010\u00a0words in 1:01, no\u00a0hints"),
    ).toHaveFocus();
    expect(readGameRecords()).toEqual({
      memory: { easy: { moves: 9, timeMs: 1000 } },
      tileSlide: {},
      wordScramble: { easy: { solved: 9, hints: 0, timeMs: 61_000 } },
      miniSudoku: {},
      goodnightWindows: {},
      pixelPicture: {},
    });

    fireEvent.click(button("Play again"));
    expect(heading("Word 1 of 10")).toHaveFocus();
    expect(screen.getByText(/^Best on Easy:/)).toHaveTextContent(
      "Best on Easy: 9 of 10 words in 1:01, no hints",
    );
  });

  it.each([0, 2])("does not count a round with %i words solved", (solved) => {
    start();
    playRound(solved);
    expect(
      heading(
        `Round over: ${solved}\u00a0of\u00a010\u00a0words in 0:00, no\u00a0hints`,
      ),
    ).toHaveFocus();
    expect(
      screen.getByText("Solve at least 3 words to finish"),
    ).toBeInTheDocument();
    expect(readHistory()).toEqual([]);
    expect(readGameRecords().wordScramble).toEqual({});

    fireEvent.click(button("Play again"));
    expect(heading("Word 1 of 10")).toHaveFocus();
  });

  it("counts a round with 3 words solved", () => {
    start();
    playRound(3);
    expect(
      heading("Nice! 3\u00a0of\u00a010\u00a0words in 0:00, no\u00a0hints"),
    ).toHaveFocus();
    expect(screen.queryByText(/^Solve at least/)).not.toBeInTheDocument();
    expect(readHistory()).toHaveLength(1);
    expect(readHistory()[0].play?.result).toMatchObject({ solved: 3 });
    expect(readGameRecords().wordScramble.easy?.solved).toBe(3);
  });

  it("renders on the server without a word", () => {
    const html = renderToString(<WordScrambleScreen />);
    expect(html).toContain("Word Scramble");
    expect(html).not.toContain("Word 1 of");
  });
});
