import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DailyCard } from "@/components/daily/DailyCard";
import { DailyScreen } from "@/components/daily/DailyScreen";
import { createLightsGame, solveLights } from "@/lib/games/lights";
import { seededRandom } from "@/lib/games/random";
import { createWordScrambleGame } from "@/lib/games/word-scramble";
import {
  DAILY_KEY,
  readDailyRecords,
  readGameRecords,
  readHistory,
} from "@/lib/storage";

const button = (name: string | RegExp) => screen.getByRole("button", { name });
/** Turns the first window and back, so the puzzle is as it was. */
function touch() {
  for (let press = 0; press < 2; press += 1) {
    fireEvent.click(screen.getAllByRole("gridcell")[0].firstElementChild!);
  }
}

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

/** Presses the shortest solution for a Goodnight Windows day. */
function solve(dayKey: string) {
  const { lights } = createLightsGame("medium", seededRandom(dayKey));
  for (const index of solveLights(lights, 4) ?? []) {
    fireEvent.click(screen.getAllByRole("gridcell")[index].firstElementChild!);
  }
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  // A Thursday: Goodnight Windows, Medium.
  vi.setSystemTime(new Date(2026, 11, 31, 12));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("DailyScreen", () => {
  it.each([27, 28, 29, 30, 31, 32, 33])(
    "gives everyone the same puzzle on December day %i",
    (day) => {
      vi.setSystemTime(new Date(2026, 11, day, 12));
      const boards = [0.1, 0.9].map((value) => {
        vi.spyOn(Math, "random").mockReturnValue(value);
        const { container, unmount } = render(<DailyScreen />);
        // React's own ids differ between the two, so leave them out.
        const board = container.innerHTML.replaceAll(/_r_\w+_/g, "");
        unmount();
        return board;
      });
      expect(boards[1]).toBe(boards[0]);
    },
  );

  it("keeps the next words the same after shuffling again", () => {
    // A Tuesday: Word Scramble, Medium.
    vi.setSystemTime(new Date(2026, 11, 29, 12));
    const letters = () =>
      screen
        .getByRole("group", { name: "Letters to use" })
        .textContent?.toLowerCase();
    const [first, second] = [false, true].map((shuffle) => {
      const { unmount } = render(<DailyScreen />);
      if (shuffle) {
        fireEvent.click(button("Shuffle again"));
      }
      fireEvent.click(button("Skip"));
      const shown = letters();
      unmount();
      localStorage.clear();
      return shown;
    });
    expect(second).toBe(first);
    const { words } = createWordScrambleGame(
      "medium",
      seededRandom("2026-12-29"),
    );
    expect([...(first ?? "")].toSorted()).toEqual([...words[1]].toSorted());
  });

  it("needs 3 solved words to finish a Word Scramble day", () => {
    // A Tuesday: Word Scramble, Medium.
    vi.setSystemTime(new Date(2026, 11, 29, 12));
    const { words } = createWordScrambleGame(
      "medium",
      seededRandom("2026-12-29"),
    );
    const playRound = (solved: number) => {
      words.forEach((word, index) => {
        if (index < solved) {
          for (const key of [...word, "Enter"]) {
            fireEvent.keyDown(document.body, { key });
          }
        } else {
          fireEvent.click(button("Skip"));
        }
      });
      wait(800);
    };
    render(<DailyScreen />);
    playRound(2);
    expect(
      screen.getByText("Solve at least 3 words to finish"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Share result" })).toBeNull();
    expect(readDailyRecords().completed).toEqual({});
    expect(readHistory()).toEqual([]);

    // The same words again.
    fireEvent.click(button("Play again"));
    playRound(3);
    expect(screen.getByRole("heading", { name: "Done today" })).toHaveFocus();
    expect(screen.getByText("Puzzle streak: 1 day")).toBeInTheDocument();
    expect(Object.keys(readDailyRecords().completed)).toEqual(["2026-12-29"]);
    expect(readHistory()).toHaveLength(1);
  });

  it("offers one level, and the same puzzle on a restart", () => {
    render(<DailyScreen />);
    expect(
      screen.getByText("31 Dec · Goodnight Windows · Medium"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Level" })).toBeNull();
    const board = () =>
      screen
        .getAllByRole("gridcell")
        .map((cell) => cell.firstElementChild?.getAttribute("aria-pressed"));
    const before = board();
    fireEvent.click(screen.getAllByRole("gridcell")[0].firstElementChild!);
    expect(board()).not.toEqual(before);
    // There is one puzzle a day, so no other one to go to.
    expect(screen.queryByRole("button", { name: "New puzzle" })).toBeNull();
    fireEvent.click(button("Restart"));
    fireEvent.click(button("Yes, start again"));
    expect(board()).toEqual(before);
  });

  it("records the day, history and streak, but no best result", () => {
    localStorage.setItem(DAILY_KEY, '{"completed":{"2026-12-30":null}}');
    const { unmount } = render(<DailyScreen />);
    solve("2026-12-31");
    wait(800);

    expect(screen.getByRole("heading", { name: "Done today" })).toHaveFocus();
    expect(screen.getByText("Puzzle streak: 2 days")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Unbored Daily · 31 Dec · Goodnight Windows · solved, on par",
      ),
    ).toBeInTheDocument();
    expect(readDailyRecords().completed["2026-12-31"]).toMatchObject({
      game: "goodnightWindows",
      level: "medium",
    });
    expect(readHistory()).toHaveLength(1);
    expect(readGameRecords().goodnightWindows).toEqual({});

    // Coming back shows the result, without taking focus.
    unmount();
    render(<DailyScreen />);
    expect(
      screen.getByRole("heading", { name: "Done today" }),
    ).not.toHaveFocus();
    expect(screen.queryByRole("grid")).toBeNull();
  });

  it("copies the result when there is no share sheet", async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    localStorage.setItem(
      DAILY_KEY,
      JSON.stringify({
        completed: {
          "2026-12-31": {
            game: "goodnightWindows",
            level: "medium",
            result: { moves: 7, par: 6, hints: 0, timeMs: 1000 },
          },
        },
      }),
    );
    render(<DailyScreen />);
    await act(async () => {
      fireEvent.click(button("Share result"));
    });
    expect(writeText).toHaveBeenCalledWith(
      "Unbored Daily · 31 Dec · Goodnight Windows · solved, par +1",
    );
    expect(screen.getByText(/^Copied/)).toHaveAttribute("aria-live", "polite");
  });

  it("moves to the new puzzle at midnight when no move was made", () => {
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 50));
    render(<DailyScreen />);
    wait(9_000);
    expect(screen.getByText(/^31 Dec/)).toBeInTheDocument();
    wait(1_000);
    expect(screen.getByText(/^1 Jan · Mini Sudoku/)).toBeInTheDocument();
  });

  it("keeps a started puzzle past midnight and counts it for its own day", () => {
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 50));
    render(<DailyScreen />);
    touch();
    wait(60_000);
    expect(screen.getByText(/^31 Dec/)).toBeInTheDocument();
    solve("2026-12-31");
    wait(800);
    expect(Object.keys(readDailyRecords().completed)).toEqual(["2026-12-31"]);
    expect(screen.getByRole("heading", { name: "Done" })).toHaveFocus();

    fireEvent.click(button("Go to today's puzzle"));
    expect(screen.getByText(/^1 Jan · Mini Sudoku/)).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveFocus();
    expect(screen.getByRole("grid", { name: /^Sudoku/ })).toBeInTheDocument();
  });

  it("renders on the server without a date", () => {
    const html = renderToString(<DailyScreen />);
    expect(html).toContain("Daily puzzle");
    expect(html).not.toContain("Dec");
  });
});

describe("DailyCard", () => {
  it("names today's game, then says it is done with the streak", () => {
    const { unmount } = render(<DailyCard />);
    expect(screen.getByText("Goodnight Windows")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Play today's puzzle" }),
    ).toHaveAttribute("href", "/daily");
    unmount();

    localStorage.setItem(DAILY_KEY, '{"completed":{"2026-12-31":null}}');
    render(<DailyCard />);
    expect(
      screen.getByText("Done today · 1-day puzzle streak"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "See result of today's puzzle" }),
    ).toBeInTheDocument();
  });

  it("does not guess the day on the server", () => {
    expect(renderToString(<DailyCard />)).toContain("A new one every day");
  });
});
