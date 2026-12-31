import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LightsScreen } from "@/components/games/LightsScreen";
import { MemoryMatchScreen } from "@/components/games/MemoryMatchScreen";
import { PixelPictureScreen } from "@/components/games/PixelPictureScreen";
import { SudokuScreen } from "@/components/games/SudokuScreen";
import { TileSlideScreen } from "@/components/games/TileSlideScreen";
import { WordScrambleScreen } from "@/components/games/WordScrambleScreen";
import { seededRandom } from "@/lib/games/random";

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const names = (elements: HTMLElement[]) =>
  elements.map((element) => element.getAttribute("aria-label")).join();
const cells = () => within(screen.getByRole("grid")).getAllByRole("button");

/** Turns over every card once, because only that shows the deck. */
function readDeck() {
  return cells()
    .map((_, index) => {
      fireEvent.click(cells()[index]);
      return cells()[index].getAttribute("aria-label")?.split(", ")[1];
    })
    .join();
}

/** Skips to the last word, to see the letters of all of them. */
function readRound() {
  return Array.from({ length: 10 }, (_, index) => {
    const letters = within(
      screen.getByRole("group", { name: "Letters to use" }),
    ).getAllByRole("button");
    const text = letters.map((letter) => letter.textContent).join("");
    if (index < 9) {
      fireEvent.click(button("Skip"));
    }
    return text;
  }).join();
}

const readTiles = () =>
  names(
    within(screen.getByRole("group", { name: /^Board/ })).getAllByRole(
      "button",
    ),
  );

const readClues = () =>
  screen
    .getAllByRole("listitem")
    .map((clue) => clue.textContent)
    .join();

interface Case {
  Screen: ComponentType;
  /** Tells one puzzle from another. Reading some of them makes moves. */
  read: () => string;
  move: () => void;
}

const CASES: Record<string, Case> = {
  "Memory Match": {
    Screen: MemoryMatchScreen,
    read: readDeck,
    move: () => fireEvent.click(button("Card 1, face down")),
  },
  "Word Scramble": {
    Screen: WordScrambleScreen,
    read: readRound,
    move: () => fireEvent.click(button(/^Reveal next letter/)),
  },
  "Tile Slide": {
    Screen: TileSlideScreen,
    read: readTiles,
    move: () =>
      fireEvent.click(screen.getAllByRole("button", { name: /can move$/ })[0]),
  },
  "Mini Sudoku": {
    Screen: SudokuScreen,
    read: () => names(cells()),
    move: () => fireEvent.click(button("Hint")),
  },
  "Goodnight Windows": {
    Screen: LightsScreen,
    read: () => names(cells()),
    move: () => fireEvent.click(cells()[4]),
  },
  "Pixel Picture": {
    Screen: PixelPictureScreen,
    read: () => `${readClues()} ${names(cells())}`,
    move: () => fireEvent.click(cells()[2]),
  },
};

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockImplementation(seededRandom("restart"));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe.each(Object.entries(CASES))("%s", (_, { Screen, read, move }) => {
  it("restarts the same puzzle, and asks first once a move was made", () => {
    render(<Screen />);
    // Nothing is lost yet, so there is nothing to ask.
    fireEvent.click(button("Restart"));
    expect(screen.queryByRole("dialog")).toBeNull();

    const puzzle = read();
    // Reading the deck or the words was a move; for the rest, make one.
    move();
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByText("0:03")).toBeInTheDocument();

    fireEvent.click(button("Restart"));
    expect(
      screen.getByRole("dialog", { name: "Restart this puzzle?" }),
    ).toBeInTheDocument();
    fireEvent.click(button("Keep playing"));
    expect(screen.getByText("0:03")).toBeInTheDocument();

    fireEvent.click(button("Restart"));
    fireEvent.click(button("Yes, start again"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("0:00")).toBeInTheDocument();
    expect(read()).toBe(puzzle);
  });

  it("deals another puzzle, and asks first once a move was made", () => {
    render(<Screen />);
    fireEvent.click(button("New puzzle"));
    expect(screen.queryByRole("dialog")).toBeNull();
    const puzzle = read();
    move();
    fireEvent.click(button("New puzzle"));
    expect(
      screen.getByRole("dialog", { name: "Start a new puzzle?" }),
    ).toBeInTheDocument();
    fireEvent.click(button("Yes, start a new one"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("0:00")).toBeInTheDocument();
    expect(read()).not.toBe(puzzle);
  });
});
