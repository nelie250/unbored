import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DailyScreen } from "@/components/daily/DailyScreen";
import { LightsScreen } from "@/components/games/LightsScreen";
import { MemoryMatchScreen } from "@/components/games/MemoryMatchScreen";
import { PixelPictureScreen } from "@/components/games/PixelPictureScreen";
import { SudokuScreen } from "@/components/games/SudokuScreen";
import { TileSlideScreen } from "@/components/games/TileSlideScreen";
import { WordScrambleScreen } from "@/components/games/WordScrambleScreen";
import { solveLights } from "@/lib/games/lights";
import {
  CURRENT_GAMES_KEY,
  readCurrentGame,
  readStoredJson,
} from "@/lib/storage";

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const press = (name: string | RegExp) => fireEvent.click(button(name));

/** Time, counts, level and every piece of the board. */
const page = () =>
  [...screen.getByRole("main").querySelectorAll("button, dd")].map(
    (element) =>
      `${element.getAttribute("aria-label") ?? element.textContent} ${element.getAttribute("aria-pressed")}`,
  );

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

const slide = () =>
  fireEvent.click(screen.getAllByRole("button", { name: /can move$/ })[0]);

/** Another level than the first one, and a few moves with a hint. */
const CASES: Record<string, [Screen: ComponentType, play: () => void]> = {
  "Memory Match": [
    MemoryMatchScreen,
    () => {
      press("Medium");
      press("Card 1, face down");
    },
  ],
  "Word Scramble": [
    WordScrambleScreen,
    () => {
      press("Hard");
      press("Skip");
      press(/^Reveal next letter/);
    },
  ],
  "Tile Slide": [
    TileSlideScreen,
    () => {
      slide();
      slide();
      slide();
    },
  ],
  "Mini Sudoku": [
    SudokuScreen,
    () => {
      press("6 by 6 Easy");
      press("Hint");
      press("Hint");
    },
  ],
  "Goodnight Windows": [
    LightsScreen,
    () => {
      press("Medium");
      press(/^Row 2, column 2,/);
      press("Hint");
    },
  ],
  "Pixel Picture": [
    PixelPictureScreen,
    () => {
      press("Medium");
      press("Hint");
      press("Hint");
    },
  ],
  "Daily puzzle": [
    DailyScreen,
    () => {
      press(/^Row 2, column 2,/);
      press("Hint");
    },
  ],
};

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  // A Thursday: Goodnight Windows, Medium.
  vi.setSystemTime(new Date(2026, 11, 31, 12));
});

afterEach(() => {
  vi.useRealTimers();
});

describe.each(Object.entries(CASES))("%s", (_, [Screen, play]) => {
  it("goes on with the same game after a reload", () => {
    const { unmount } = render(<Screen />);
    play();
    wait(4000);
    const before = page();
    expect(before.join()).toContain("0:04");
    unmount();

    const { unmount: unmountAgain } = render(<Screen />);
    expect(page()).toEqual(before);
    // The clock waits for the next move.
    wait(5000);
    expect(page()).toEqual(before);
    // It is still a game in progress, so leaving it asks first.
    press("Restart");
    press("Yes, start again");
    const restarted = page();
    expect(restarted.join()).toContain("0:00");
    expect(restarted).not.toEqual(before);
    unmountAgain();

    render(<Screen />);
    expect(page()).toEqual(restarted);
    press("Restart");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("deals a new game when what was saved is broken", () => {
    localStorage.setItem(
      CURRENT_GAMES_KEY,
      JSON.stringify(
        Object.fromEntries(
          [
            "memory",
            "tileSlide",
            "wordScramble",
            "miniSudoku",
            "goodnightWindows",
            "pixelPicture",
            "daily",
          ].map((slot) => [slot, { state: { size: "easy", level: "easy" } }]),
        ),
      ),
    );
    render(<Screen />);
    expect(page().join()).toContain("0:00");
    expect(button("Restart")).toBeInTheDocument();
  });
});

it("forgets the game when it is won, and for a new puzzle", () => {
  render(<LightsScreen />);
  press(/^Row 1, column 1,/);
  expect(readCurrentGame("goodnightWindows", null)).not.toBeNull();
  press("New puzzle");
  press("Yes, start a new one");
  expect(readStoredJson(CURRENT_GAMES_KEY)).toEqual({});

  press(/^Row 1, column 1,/);
  const saved = readCurrentGame("goodnightWindows", null);
  for (const index of solveLights(saved?.state.lights ?? [], 3) ?? []) {
    fireEvent.click(screen.getAllByRole("gridcell")[index].firstElementChild!);
  }
  expect(readStoredJson(CURRENT_GAMES_KEY)).toEqual({});
});

it("does not bring back yesterday's daily puzzle", () => {
  const { unmount } = render(<DailyScreen />);
  press("Hint");
  unmount();
  vi.setSystemTime(new Date(2027, 0, 1, 12));
  render(<DailyScreen />);
  expect(screen.getByText(/^1 Jan · Mini Sudoku/)).toBeInTheDocument();
  expect(page().join()).toContain("0:00");
});
