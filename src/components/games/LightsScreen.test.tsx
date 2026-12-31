import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LightsScreen } from "@/components/games/LightsScreen";
import { createLightsGame, solveLights } from "@/lib/games/lights";
import { GAMES_KEY, readGameRecords, readHistory } from "@/lib/storage";

/** The puzzle that Math.random = 0 gives. */
const { lights, par } = createLightsGame("easy", () => 0);
const solution = solveLights(lights, 3)!;
const place = (index: number) =>
  `Row ${Math.floor(index / 3) + 1}, column ${(index % 3) + 1}`;

const button = (name: RegExp | string) => screen.getByRole("button", { name });
const light = (index: number) => button(new RegExp(`^${place(index)},`));

function deal() {
  render(<LightsScreen />);
  fireEvent.click(button(/^Easy/));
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

describe("LightsScreen", () => {
  it.each([
    [/^Easy/, 3],
    [/^Medium/, 4],
    [/^Hard/, 5],
  ])("shows a grid for %s with its par", (level, size) => {
    render(<LightsScreen />);
    fireEvent.click(button(level));
    const grid = within(screen.getByRole("grid"));
    expect(grid.getAllByRole("row")).toHaveLength(size);
    expect(grid.getAllByRole("gridcell")).toHaveLength(size * size);
    expect(screen.getByText(/^Par: \d+$/)).toBeInTheDocument();
    expect(document.body).toHaveFocus();
  });

  it("switches a window and its neighbours, and says how many are on", () => {
    deal();
    const states = () =>
      within(screen.getByRole("grid"))
        .getAllByRole("button")
        .map((element) => element.getAttribute("aria-pressed") === "true");
    expect(states()).toEqual(lights);
    fireEvent.click(light(4));
    const cross = [1, 3, 4, 5, 7];
    const expected = lights.map((on, index) => on !== cross.includes(index));
    expect(states()).toEqual(expected);
    expect(light(4)).toHaveAccessibleName(
      `${place(4)}, ${expected[4] ? "on" : "off"}`,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      `${expected.filter(Boolean).length} still on`,
    );
  });

  it("moves with the arrow keys, using one Tab stop", () => {
    deal();
    fireEvent.keyDown(light(0), { key: "ArrowRight" });
    fireEvent.keyDown(light(1), { key: "ArrowDown" });
    expect(light(4)).toHaveFocus();
    expect(
      within(screen.getByRole("grid"))
        .getAllByRole("button")
        .filter((element) => element.tabIndex === 0),
    ).toEqual([light(4)]);
  });

  it("highlights a hint until the next press, and counts it once", () => {
    deal();
    fireEvent.click(button("Hint"));
    fireEvent.click(button("Hint"));
    const hinted = button(/, hint$/);
    expect(hinted).toBe(light(solution[0]));
    expect(
      screen.getByText(`Hint: press ${place(solution[0]).toLowerCase()}.`),
    ).toHaveAttribute("aria-live", "polite");
    expect(screen.getByText("Hints").nextSibling).toHaveTextContent("1");
    fireEvent.click(hinted);
    expect(screen.queryByRole("button", { name: /, hint$/ })).toBeNull();
    expect(screen.queryByText(/^Hint:/)).toBeNull();
  });

  it("starts the clock with a hint too, but not after the last press", () => {
    deal();
    fireEvent.click(button("Hint"));
    wait(3000);
    expect(screen.getByText("0:03")).toBeInTheDocument();
    for (const index of solution) {
      fireEvent.click(light(index));
    }
    fireEvent.click(button("Hint"));
    wait(600);
    expect(screen.getByText("0:03")).toBeInTheDocument();
  });

  it("finishes against par, saves next to older data, and plays again", () => {
    localStorage.setItem(
      GAMES_KEY,
      '{"memory":{"easy":{"moves":9,"timeMs":1000}}}',
    );
    deal();
    // Looking is free: the clock starts with the first press.
    wait(30_000);
    expect(screen.getByText("0:00")).toBeInTheDocument();
    fireEvent.click(light(8));
    wait(61_000);
    // Two wasted presses, then the shortest solution.
    for (const index of [8, ...solution]) {
      fireEvent.click(light(index));
    }
    const summary = `Solved in ${par + 2} moves, par ${par}`;
    expect(screen.getByText(`${summary}. Goodnight!`)).toHaveAttribute(
      "aria-live",
      "polite",
    );
    wait(800);
    expect(
      screen.getByRole("heading", {
        name: `Nice! Solved in ${par + 2}\u00a0moves, par\u00a0${par}`,
      }),
    ).toHaveFocus();
    expect(screen.getByText("1:01 with no hints")).toBeInTheDocument();
    expect(readGameRecords()).toEqual({
      memory: { easy: { moves: 9, timeMs: 1000 } },
      tileSlide: {},
      wordScramble: {},
      miniSudoku: {},
      goodnightWindows: {
        easy: { moves: par + 2, par, hints: 0, timeMs: 61_000 },
      },
      pixelPicture: {},
    });
    expect(readHistory()).toEqual([
      expect.objectContaining({
        activityId: "goodnight-windows",
        minutesSpent: 1,
        finishedEarly: false,
        play: {
          game: "goodnightWindows",
          level: "easy",
          result: { moves: par + 2, par, hints: 0, timeMs: 61_000 },
        },
      }),
    ]);

    fireEvent.click(button("Play again"));
    expect(light(0)).toHaveFocus();
    expect(screen.getByText(/^Best on Easy:/)).toHaveTextContent(
      `Best on Easy: ${par + 2} moves, par ${par}, in 1:01 with no hints`,
    );
  });

  it("renders on the server without a board", () => {
    const html = renderToString(<LightsScreen />);
    expect(html).toContain("Goodnight Windows");
    expect(html).not.toContain("Row 1");
  });
});
