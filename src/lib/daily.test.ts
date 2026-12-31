import { describe, expect, it } from "vitest";

import { toLocalDayKey } from "@/lib/calendar";
import {
  DAILY_ROTATION,
  dailyPar,
  dailyPuzzleFor,
  dailyStreak,
  formatDailyShare,
  isDayDone,
  sanitizeDailyRecords,
  withDayDone,
} from "@/lib/daily";
import { createLightsGame } from "@/lib/games/lights";
import { createMemoryGame } from "@/lib/games/memory";
import { createPixelGame, pictureForDay } from "@/lib/games/pixel-picture";
import { seededRandom } from "@/lib/games/random";
import { createSudokuGame } from "@/lib/games/sudoku";
import { createTileSlideGame } from "@/lib/games/tile-slide";
import { createWordScrambleGame } from "@/lib/games/word-scramble";
import type { DailyRecords } from "@/types/daily";
import { GAME_LEVELS, type GamePlay } from "@/types/games";

/** Day keys from a local date on. */
function daysFrom(start: Date, count: number): string[] {
  return Array.from({ length: count }, (_, offset) =>
    toLocalDayKey(
      new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset),
    ),
  );
}

/** Makes the day's puzzle the way its game screen does. */
function makePuzzle(dayKey: string): unknown {
  const random = seededRandom(dayKey);
  const slot = DAILY_ROTATION.find(
    ({ game, level }) =>
      game === dailyPuzzleFor(dayKey).game &&
      level === dailyPuzzleFor(dayKey).level,
  );
  switch (slot?.game) {
    case "memory":
      return createMemoryGame(slot.level, random);
    case "tileSlide":
      return createTileSlideGame(slot.level, random);
    case "wordScramble":
      return createWordScrambleGame(slot.level, random);
    case "miniSudoku":
      return createSudokuGame(slot.level, random);
    case "pixelPicture":
      return createPixelGame(slot.level, pictureForDay(slot.level, dayKey));
    case "goodnightWindows":
      return createLightsGame(slot.level, random);
    default:
      throw new Error(`Nothing for ${dayKey}`);
  }
}

describe("dailyPar", () => {
  it("is the par of the puzzle that the game deals, for a year", () => {
    for (const dayKey of daysFrom(new Date(2026, 11, 31), 365)) {
      expect(dailyPar(dayKey)).toBe(
        dailyPuzzleFor(dayKey).game === "goodnightWindows"
          ? (makePuzzle(dayKey) as { par: number }).par
          : null,
      );
    }
  });
});

const PLAY: GamePlay = {
  game: "goodnightWindows",
  level: "medium",
  result: { moves: 6, par: 5, hints: 0, timeMs: 61_000 },
};

function done(...days: string[]): DailyRecords {
  return { completed: Object.fromEntries(days.map((day) => [day, PLAY])) };
}

describe("the puzzle of a day", () => {
  const month = daysFrom(new Date(2026, 11, 1), 35);

  it("is identical for everyone on the same date", () => {
    for (const day of month) {
      expect(makePuzzle(day)).toEqual(makePuzzle(day));
    }
  });

  it("is different on every date", () => {
    const puzzles = month.map((day) => JSON.stringify(makePuzzle(day)));
    expect(new Set(puzzles).size).toBe(month.length);
  });

  it("changes at local midnight, not before", () => {
    const at = (...time: [number, number, number, number, number, number]) =>
      dailyPuzzleFor(toLocalDayKey(new Date(...time)));
    const lastNight = at(2026, 11, 31, 23, 59, 59);
    expect(lastNight).toEqual(at(2026, 11, 31, 0, 0, 0));
    expect(at(2027, 0, 1, 0, 0, 0)).not.toEqual(lastNight);
  });

  it("goes through all six games every week, by day of the week", () => {
    for (let start = 0; start < 28; start += 1) {
      const week = month.slice(start, start + 7).map(dailyPuzzleFor);
      expect(new Set(week.map(({ game }) => game))).toEqual(
        new Set(Object.keys(GAME_LEVELS)),
      );
    }
    for (const day of daysFrom(new Date(2026, 11, 1), 400)) {
      const [year, monthNumber, date] = day.split("-").map(Number);
      const weekday = new Date(year, monthNumber - 1, date).getDay();
      expect(dailyPuzzleFor(day)).toEqual({
        dayKey: day,
        ...DAILY_ROTATION[weekday],
      });
    }
  });

  it("never has the same game two days in a row", () => {
    DAILY_ROTATION.forEach(({ game }, index) => {
      expect(DAILY_ROTATION[(index + 1) % 7].game).not.toBe(game);
    });
  });
});

describe("finished days", () => {
  it("keeps the first finish of a day", () => {
    const first = withDayDone(done(), "2026-12-31", PLAY);
    expect(isDayDone(first, "2026-12-31")).toBe(true);
    expect(isDayDone(first, "2027-01-01")).toBe(false);
    const other = { ...PLAY, result: { ...PLAY.result, timeMs: 1 } };
    expect(withDayDone(first, "2026-12-31", other)).toBe(first);
  });

  it.each([
    ["nothing", null],
    ["a list", []],
    ["records without any day", {}],
    ["a broken list of days", { completed: "yes" }],
  ])("reads %s as no days", (_, value) => {
    expect(sanitizeDailyRecords(value)).toEqual({ completed: {} });
  });

  it("drops impossible dates, and keeps a day with an unreadable result", () => {
    expect(
      sanitizeDailyRecords({
        completed: {
          "2026-12-30": { game: "chess" },
          "2026-12-31": { ...PLAY, extra: true },
          "2026-02-30": PLAY,
        },
        later: 1,
      }),
    ).toEqual({ completed: { "2026-12-30": null, "2026-12-31": PLAY } });
  });
});

describe("dailyStreak", () => {
  const streak = (records: DailyRecords, today: string) =>
    dailyStreak(records, today).current;

  it("counts days in a row, over a new year and in any order", () => {
    const records = done("2027-01-01", "2026-12-30", "2026-12-31");
    expect(streak(records, "2027-01-01")).toBe(3);
  });

  it("waits for today, and starts again after a missed day", () => {
    const records = done("2026-12-28", "2026-12-29", "2026-12-30");
    expect(streak(records, "2026-12-31")).toBe(3);
    expect(streak(records, "2027-01-01")).toBe(0);
    expect(streak(withDayDone(records, "2027-01-01", PLAY), "2027-01-01")).toBe(
      1,
    );
  });

  it("is not broken by the clocks changing", () => {
    for (const start of [new Date(2026, 2, 1), new Date(2026, 9, 1)]) {
      const days = daysFrom(start, 45);
      expect(streak(done(...days), days[44])).toBe(45);
    }
  });

  it("is 0 before the first puzzle", () => {
    expect(streak(done(), "2026-12-31")).toBe(0);
  });
});

describe("formatDailyShare", () => {
  it.each<[string, GamePlay]>([
    ["Goodnight Windows · solved, par +1", PLAY],
    [
      "Goodnight Windows · solved, on par, 2 hints",
      { ...PLAY, result: { moves: 5, par: 5, hints: 2, timeMs: 1 } },
    ],
    [
      "Memory Match · solved, 14 moves",
      { game: "memory", level: "medium", result: { moves: 14, timeMs: 1 } },
    ],
    [
      "Tile Slide · solved, 1 move",
      { game: "tileSlide", level: "easy", result: { moves: 1, timeMs: 1 } },
    ],
    [
      "Word Scramble · 8 of 10 words",
      {
        game: "wordScramble",
        level: "hard",
        result: { solved: 8, hints: 3, timeMs: 1 },
      },
    ],
    [
      "Mini Sudoku · solved, no hints",
      {
        game: "miniSudoku",
        level: "6-easy",
        result: { hints: 0, timeMs: 1 },
      },
    ],
    [
      "Pixel Picture · solved, 1 hint",
      {
        game: "pixelPicture",
        level: "medium",
        result: { hints: 1, timeMs: 1 },
      },
    ],
  ])("ends with %s", (ending, play) => {
    expect(formatDailyShare("2026-12-31", play)).toBe(
      `Unbored Daily · 31 Dec · ${ending}`,
    );
  });
});
