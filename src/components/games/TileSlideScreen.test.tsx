import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TileSlideScreen } from "@/components/games/TileSlideScreen";
import { GAMES_KEY, readGameRecords } from "@/lib/storage";

const button = (name: RegExp | string) => screen.getByRole("button", { name });
const movable = (tile: number) => button(`Tile ${tile}, can move`);
const board = () => screen.getByRole("group", { name: /^Board/ });
const status = () => screen.getByRole("status");

/** Solves the board that Math.random = 0 gives; see tile-slide.test.ts. */
const SOLUTION = [6, 3, 2, 5, 8, 6, 3, 2, 5, 8];

function start(size: RegExp = /^Easy/) {
  render(<TileSlideScreen />);
  fireEvent.click(button(size));
}

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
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

describe("TileSlideScreen", () => {
  it.each([
    [/^Easy/, 8, "Board, 3 by 3"],
    [/^Medium/, 15, "Board, 4 by 4"],
  ])(
    "deals %s, and opening the page does not take focus",
    (size, count, name) => {
      start(size);
      expect(board()).toHaveAccessibleName(name);
      expect(board()).toHaveAccessibleDescription(/slides the way the arrow/);
      expect(screen.getAllByRole("button", { name: /^Tile/ })).toHaveLength(
        count,
      );
      expect(document.body).toHaveFocus();
    },
  );

  it("slides only tiles next to the space, and focus follows", () => {
    start();
    fireEvent.click(button("Tile 1"));
    expect(screen.getByText("0")).toBeInTheDocument();
    expect(button("Tile 1")).toHaveAttribute("aria-disabled", "true");

    fireEvent.click(movable(6));
    expect(movable(6)).toHaveFocus();
    expect(movable(6)).toHaveAttribute("data-slid", "right");
    expect(movable(1)).toHaveAttribute("tabindex", "0");
    expect(status()).toBeEmptyDOMElement();
  });

  it("slides a tile the way the arrow points", () => {
    start();
    // The space is at the top right, so nothing can slide down or left.
    fireEvent.keyDown(board(), { key: "ArrowDown" });
    fireEvent.keyDown(board(), { key: "ArrowLeft" });
    expect(screen.getByText("0")).toBeInTheDocument();
    fireEvent.keyDown(board(), { key: "ArrowRight" });
    expect(movable(6)).toHaveFocus();
    fireEvent.keyDown(board(), { key: "ArrowUp" });
    expect(movable(3)).toHaveFocus();
  });

  it("finishes, saves the best next to older data, and plays again", () => {
    localStorage.setItem(
      GAMES_KEY,
      '{"memory":{"easy":{"moves":9,"timeMs":1000}}}',
    );
    start();
    fireEvent.click(movable(SOLUTION[0]));
    wait(61_000);
    for (const tile of SOLUTION.slice(1)) {
      expect(status()).toBeEmptyDOMElement();
      fireEvent.click(movable(tile));
    }
    expect(status()).toHaveTextContent("Solved in 10 moves");
    wait(800);
    expect(
      screen.getByRole("heading", { name: "Nice! 10\u00a0moves in 1:01" }),
    ).toHaveFocus();
    expect(readGameRecords()).toEqual({
      memory: { easy: { moves: 9, timeMs: 1000 } },
      tileSlide: { easy: { moves: 10, timeMs: 61_000 } },
      wordScramble: {},
      miniSudoku: {},
      goodnightWindows: {},
      pixelPicture: {},
    });

    fireEvent.click(button("Play again"));
    expect(document.activeElement).toHaveAccessibleName(/can move$/);
    expect(screen.getByText(/^Best on Easy:/)).toHaveTextContent(
      "Best on Easy: 10 moves in 1:01",
    );
  });

  it("restarts without taking focus from the button", () => {
    start();
    fireEvent.click(movable(6));
    const restart = button("Restart");
    restart.focus();
    fireEvent.click(restart);
    fireEvent.click(button("Yes, start again"));
    expect(restart).toHaveFocus();
    expect(screen.getByText("0")).toBeInTheDocument();
  });

  it("renders on the server without a board", () => {
    const html = renderToString(<TileSlideScreen />);
    expect(html).toContain("Tile Slide");
    expect(html).not.toContain("3 by 3");
  });
});
