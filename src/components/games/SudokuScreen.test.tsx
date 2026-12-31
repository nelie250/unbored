import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SudokuScreen } from "@/components/games/SudokuScreen";
import { EMPTY, createSudokuGame } from "@/lib/games/sudoku";
import { GAMES_KEY, readGameRecords } from "@/lib/storage";

/** The puzzle that Math.random = 0 gives. */
const { start, solution } = createSudokuGame("4-easy", () => 0);
const open = start.flatMap((number, index) =>
  number === EMPTY ? [index] : [],
);
const given = start.findIndex((number) => number !== EMPTY);
const place = (index: number) =>
  `Row ${Math.floor(index / 4) + 1}, column ${(index % 4) + 1}`;

const button = (name: RegExp | string) => screen.getByRole("button", { name });
const cell = (index: number) => button(new RegExp(`^${place(index)},`));
const status = () => screen.getByRole("status");

function press(key: string) {
  fireEvent.keyDown(document.activeElement!, { key });
}

function deal() {
  render(<SudokuScreen />);
  cell(open[0]).focus();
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

describe("SudokuScreen", () => {
  it.each([
    [/^4 by 4 Hard/, 4],
    [/^6 by 6 Easy/, 6],
  ])("shows a grid for %s with an empty cell selected", (level, size) => {
    render(<SudokuScreen />);
    fireEvent.click(button(level));
    const grid = within(screen.getByRole("grid"));
    expect(grid.getAllByRole("row")).toHaveLength(size);
    expect(grid.getAllByRole("gridcell")).toHaveLength(size * size);
    expect(document.body).toHaveFocus();
    const [chosen, ...others] = grid.getAllByRole("gridcell", {
      selected: true,
    });
    expect(others).toEqual([]);
    expect(chosen.firstElementChild).toHaveAccessibleName(/, empty$/);
    expect(
      within(screen.getByRole("group", { name: "Numbers" })).getAllByRole(
        "button",
      ),
    ).toHaveLength(size);
  });

  it("writes by typing and with the pad, and clears", () => {
    deal();
    const [index] = open;
    expect(cell(index)).toHaveFocus();
    press("3");
    expect(cell(index)).toHaveAccessibleName(`${place(index)}, 3`);
    expect(status()).toHaveTextContent(`${place(index)}, 3`);
    press("Backspace");
    expect(cell(index)).toHaveAccessibleName(`${place(index)}, empty`);

    const two = button("Write 2");
    two.focus();
    fireEvent.click(two);
    expect(cell(index)).toHaveAccessibleName(`${place(index)}, 2`);
    // Typing goes on in the selected cell, even from the pad.
    press("4");
    expect(cell(index)).toHaveAccessibleName(`${place(index)}, 4`);
    press("9");
    expect(cell(index)).toHaveAccessibleName(`${place(index)}, 4`);
    press("Delete");
    fireEvent.click(two);
    fireEvent.click(button("Clear cell"));
    expect(cell(index)).toHaveAccessibleName(`${place(index)}, empty`);
  });

  it("moves with the arrow keys, using one Tab stop", () => {
    deal();
    fireEvent.click(cell(0));
    press("ArrowRight");
    press("ArrowDown");
    expect(cell(5)).toHaveFocus();
    expect(
      within(screen.getByRole("grid"))
        .getAllByRole("button")
        .filter((element) => element.tabIndex === 0),
    ).toEqual([cell(5)]);
    button("Write 1").focus();
    press("ArrowLeft");
    expect(cell(4)).toHaveFocus();
  });

  it("keeps starting numbers", () => {
    deal();
    fireEvent.click(cell(given));
    press(String((start[given] % 4) + 1));
    press("Backspace");
    expect(cell(given)).toHaveAccessibleName(
      `${place(given)}, ${start[given]}, given`,
    );
    expect(
      screen.getByText("That is a starting number, so it stays."),
    ).toBeInTheDocument();
  });

  it("marks conflicts only when asked", () => {
    deal();
    const [index] = open;
    const row = Math.floor(index / 4) * 4;
    const other = [0, 1, 2, 3]
      .map((column) => row + column)
      .find((peer) => start[peer] !== EMPTY)!;
    press(String(start[other]));
    expect(screen.queryByRole("button", { name: /conflict$/ })).toBeNull();

    const toggle = button("Show conflicts");
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(cell(index)).toHaveAccessibleName(/, conflict$/);
    expect(cell(other)).toHaveAccessibleName(/, given, conflict$/);
    fireEvent.click(toggle);
    expect(cell(index)).not.toHaveAccessibleName(/conflict/);
  });

  it("says when the full grid is not right yet", () => {
    deal();
    for (const index of open) {
      fireEvent.click(cell(index));
      press(
        String(index === open[0] ? (solution[index] % 4) + 1 : solution[index]),
      );
    }
    expect(
      screen.getByText(/some numbers are not right yet/),
    ).toBeInTheDocument();
    wait(1000);
    expect(screen.getByRole("grid")).toBeInTheDocument();
  });

  it("finishes, saves the best next to older data, and plays again", () => {
    localStorage.setItem(
      GAMES_KEY,
      '{"memory":{"easy":{"moves":9,"timeMs":1000}}}',
    );
    deal();
    // Looking is free: the clock starts with the first number.
    wait(30_000);
    expect(screen.getByText("0:00")).toBeInTheDocument();
    fireEvent.click(button("Hint"));
    wait(61_000);
    expect(
      screen.getByText(
        `Hint: ${place(open[0]).toLowerCase()} is ${solution[open[0]]}.`,
      ),
    ).toBeInTheDocument();
    expect(cell(open[0])).toHaveAccessibleName(/, hint$/);
    for (const index of open.slice(1)) {
      fireEvent.click(cell(index));
      press(String(solution[index]));
    }
    const solved = screen.getByText(/^Solved!/);
    expect(solved).toHaveAttribute("aria-live", "polite");
    wait(800);
    expect(
      screen.getByRole("heading", { name: "Nice! 1:01 with 1\u00a0hint" }),
    ).toHaveFocus();
    expect(readGameRecords()).toEqual({
      memory: { easy: { moves: 9, timeMs: 1000 } },
      tileSlide: {},
      wordScramble: {},
      miniSudoku: { "4-easy": { hints: 1, timeMs: 61_000 } },
      goodnightWindows: {},
      pixelPicture: {},
    });

    fireEvent.click(button("Play again"));
    expect(cell(open[0])).toHaveFocus();
    expect(screen.getByText(/^Best on 4 by 4 Easy:/)).toHaveTextContent(
      "Best on 4 by 4 Easy: 1:01 with 1 hint",
    );
  });

  it("restarts without taking focus from the button", () => {
    deal();
    const restart = button("Restart");
    restart.focus();
    fireEvent.click(restart);
    expect(restart).toHaveFocus();
  });

  it("renders on the server without a grid", () => {
    const html = renderToString(<SudokuScreen />);
    expect(html).toContain("Mini Sudoku");
    expect(html).not.toContain('role="grid"');
  });
});
