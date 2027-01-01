import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { PickUp } from "@/components/PickUp";
import { TileSlideScreen } from "@/components/games/TileSlideScreen";
import { toLocalDayKey } from "@/lib/calendar";
import { dailyPuzzleFor } from "@/lib/daily";
import { seededRandom } from "@/lib/games/random";
import { createSudokuGame } from "@/lib/games/sudoku";
import { createTileSlideGame } from "@/lib/games/tile-slide";
import { calculateStreak } from "@/lib/streak";
import {
  readDailyRecords,
  readGamesInProgress,
  readHistory,
  readSavedActivityIds,
  writeCurrentGame,
  writeSavedActivityIds,
} from "@/lib/storage";

const TODAY = toLocalDayKey(new Date());

function playTwoGames() {
  writeCurrentGame("tileSlide", null, {
    state: { ...createTileSlideGame("easy", seededRandom("a")), moves: 3 },
    elapsedMs: 125_000,
    started: true,
  });
  writeCurrentGame("miniSudoku", null, {
    state: createSudokuGame("4-easy", seededRandom("b")),
    elapsedMs: 5_000,
    started: true,
  });
}

const gamesLeft = () => readGamesInProgress(TODAY).map(({ game }) => game);
const button = (name: string) => screen.getByRole("button", { name });

function renderPickUp() {
  return render(
    <main tabIndex={-1}>
      <PickUp />
    </main>,
  );
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
});

it("marks a saved activity done: in History, in the streak, and off the list", async () => {
  const user = userEvent.setup();
  writeSavedActivityIds(["sketch-object-closest", "take-five-slow-breaths"]);
  renderPickUp();

  await user.click(button("Mark Take five slow breaths done"));

  expect(readHistory()).toMatchObject([
    {
      activityId: "take-five-slow-breaths",
      minutesSpent: 5,
      finishedEarly: false,
    },
  ]);
  expect(calculateStreak(readHistory())).toMatchObject({
    current: 1,
    doneToday: 1,
  });
  expect(readSavedActivityIds()).toEqual(["sketch-object-closest"]);
  expect(screen.getByRole("status")).toHaveTextContent(
    "Take five slow breaths marked done.",
  );
  // The one saved before it takes its place, and the focus.
  expect(button("Mark Sketch the object closest to you done")).toHaveFocus();
});

it("focuses a game's Remove when no activity is left to mark done", async () => {
  const user = userEvent.setup();
  playTwoGames();
  writeSavedActivityIds(["take-five-slow-breaths"]);
  renderPickUp();

  await user.click(button("Mark Take five slow breaths done"));
  expect(button("Remove Mini Sudoku")).toHaveFocus();
});

it("removes a saved activity without asking, and then leaves the page focused", async () => {
  const user = userEvent.setup();
  writeSavedActivityIds(["take-five-slow-breaths"]);
  renderPickUp();

  await user.click(button("Remove Take five slow breaths"));

  expect(readSavedActivityIds()).toEqual([]);
  expect(readHistory()).toEqual([]);
  expect(screen.queryByRole("region")).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent(
    "Take five slow breaths removed.",
  );
  expect(screen.getByRole("main")).toHaveFocus();
});

it("goes on with a game when its card is pressed, and cannot mark it done", () => {
  playTwoGames();
  writeSavedActivityIds(["take-five-slow-breaths"]);
  renderPickUp();

  expect(screen.getByRole("link", { name: /Tile Slide/ })).toHaveAttribute(
    "href",
    "/play/tile-slide",
  );
  expect(screen.getByRole("link", { name: /Mini Sudoku/ })).toHaveAttribute(
    "href",
    "/play/mini-sudoku",
  );
  // A game counts when it is finished, so only the activity has the button.
  expect(
    screen
      .getAllByRole("button", { name: /^Mark / })
      .map((item) => item.getAttribute("aria-label")),
  ).toEqual(["Mark Take five slow breaths done"]);
  expect(screen.getAllByRole("button", { name: /^Remove / })).toHaveLength(3);
});

it("asks before it removes a game", async () => {
  const user = userEvent.setup();
  playTwoGames();
  renderPickUp();

  await user.click(button("Remove Tile Slide"));
  const dialog = within(screen.getByRole("dialog"));
  expect(dialog.getByText(/This ends Tile Slide/)).toBeInTheDocument();
  await user.click(dialog.getByRole("button", { name: "Keep it" }));
  expect(gamesLeft()).toHaveLength(2);
  expect(button("Remove Tile Slide")).toHaveFocus();

  await user.click(button("Remove Tile Slide"));
  await user.click(button("Yes, remove it"));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(gamesLeft()).toEqual(["miniSudoku"]);
  expect(readHistory()).toEqual([]);
  expect(button("Remove Mini Sudoku")).toHaveFocus();
});

it("removes today's puzzle and leaves the same game alone", async () => {
  // A Wednesday: Tile Slide, Easy.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 30, 12));
  const user = userEvent.setup();
  playTwoGames();
  writeCurrentGame("tileSlide", dailyPuzzleFor("2026-12-30"), {
    state: { ...createTileSlideGame("easy", seededRandom("c")), moves: 1 },
    elapsedMs: 1_000,
    started: true,
  });
  renderPickUp();

  await user.click(button("Remove Today's puzzle"));
  await user.click(button("Yes, remove it"));

  expect(readHistory()).toEqual([]);
  expect(readDailyRecords().completed).toEqual({});
  expect(
    readGamesInProgress("2026-12-30").map(({ game, daily }) => [game, daily]),
  ).toEqual([
    ["tileSlide", false],
    ["miniSudoku", false],
  ]);
});

it("does not bring a removed game back on a page that was kept", async () => {
  const user = userEvent.setup();
  playTwoGames();
  // As Next.js does it: the page that was left is only hidden.
  const pages = (path: "game" | "home") => (
    <>
      <Activity mode={path === "game" ? "visible" : "hidden"}>
        <TileSlideScreen />
      </Activity>
      <Activity mode={path === "home" ? "visible" : "hidden"}>
        <PickUp />
      </Activity>
    </>
  );
  const moves = () => screen.getByText("Moves").nextElementSibling?.textContent;
  const { rerender } = render(pages("game"));
  expect(moves()).toBe("3");

  // Coming back to a game that was not removed goes on with it.
  rerender(pages("home"));
  rerender(pages("game"));
  expect(moves()).toBe("3");

  rerender(pages("home"));
  await user.click(button("Remove Tile Slide"));
  await user.click(button("Yes, remove it"));
  rerender(pages("game"));
  expect(moves()).toBe("0");
  rerender(pages("home"));
  expect(gamesLeft()).toEqual(["miniSudoku"]);
});
