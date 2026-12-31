import { describe, expect, it } from "vitest";

import {
  EMPTY_GAME_RECORDS,
  formatPar,
  formatResult,
  isBetterResult,
  sanitizeGameRecords,
  withResult,
} from "@/lib/games/records";

const best = { moves: 10, timeMs: 60_000 };

describe("game records", () => {
  it("prefers fewer moves, then less time", () => {
    expect(isBetterResult(best, undefined)).toBe(true);
    expect(isBetterResult({ moves: 9, timeMs: 90_000 }, best)).toBe(true);
    expect(isBetterResult({ moves: 10, timeMs: 59_000 }, best)).toBe(true);
    expect(isBetterResult({ moves: 11, timeMs: 1_000 }, best)).toBe(false);
    expect(isBetterResult(best, best)).toBe(false);
  });

  it("keeps one best per size", () => {
    const records = withResult(EMPTY_GAME_RECORDS, "memory", "easy", best);
    expect(records).toEqual({
      memory: { easy: best },
      tileSlide: {},
      wordScramble: {},
      miniSudoku: {},
      goodnightWindows: {},
      pixelPicture: {},
    });
    expect(EMPTY_GAME_RECORDS).toEqual({
      memory: {},
      tileSlide: {},
      wordScramble: {},
      miniSudoku: {},
      goodnightWindows: {},
      pixelPicture: {},
    });
    expect(
      withResult(records, "memory", "easy", { moves: 12, timeMs: 1 }),
    ).toBe(records);
    expect(
      withResult(records, "memory", "hard", { moves: 30, timeMs: 1 }).memory,
    ).toEqual({ easy: best, hard: { moves: 30, timeMs: 1 } });
  });

  it("keeps each game's bests apart", () => {
    const memory = withResult(EMPTY_GAME_RECORDS, "memory", "easy", best);
    const both = withResult(memory, "tileSlide", "easy", {
      moves: 42,
      timeMs: 5,
    });
    expect(both).toEqual({
      memory: { easy: best },
      tileSlide: { easy: { moves: 42, timeMs: 5 } },
      wordScramble: {},
      miniSudoku: {},
      goodnightWindows: {},
      pixelPicture: {},
    });
    expect(sanitizeGameRecords(both)).toEqual(both);
  });

  it("loads data saved before Tile Slide existed", () => {
    expect(sanitizeGameRecords({ memory: { hard: best } })).toEqual({
      memory: { hard: best },
      tileSlide: {},
      wordScramble: {},
      miniSudoku: {},
      goodnightWindows: {},
      pixelPicture: {},
    });
  });

  it.each([null, undefined, 42, "x", [], {}, { memory: null }, { memory: [] }])(
    "treats %j as no records",
    (value) => {
      expect(sanitizeGameRecords(value)).toEqual(EMPTY_GAME_RECORDS);
    },
  );

  it("keeps good results and drops bad ones", () => {
    expect(
      sanitizeGameRecords({
        memory: {
          easy: { ...best, extra: true },
          medium: { moves: "10", timeMs: 5 },
          hard: { moves: 0, timeMs: 5 },
          giant: best,
        },
        anotherGame: { level: 3 },
      }),
    ).toEqual({
      memory: { easy: best },
      tileSlide: {},
      wordScramble: {},
      miniSudoku: {},
      goodnightWindows: {},
      pixelPicture: {},
    });
    expect(
      sanitizeGameRecords({
        memory: { easy: { moves: 3, timeMs: -1 }, hard: { moves: 3 } },
      }),
    ).toEqual(EMPTY_GAME_RECORDS);
  });

  it("prefers more words, then fewer hints, then less time", () => {
    const words = { solved: 8, hints: 2, timeMs: 60_000 };
    expect(isBetterResult(words, undefined)).toBe(true);
    expect(isBetterResult({ solved: 9, hints: 9, timeMs: 90_000 }, words)).toBe(
      true,
    );
    expect(isBetterResult({ ...words, hints: 1, timeMs: 90_000 }, words)).toBe(
      true,
    );
    expect(isBetterResult({ ...words, timeMs: 59_000 }, words)).toBe(true);
    expect(isBetterResult(words, words)).toBe(false);
    expect(isBetterResult({ solved: 7, hints: 0, timeMs: 1 }, words)).toBe(
      false,
    );
    expect(isBetterResult({ solved: 2, hints: 0, timeMs: 1 }, undefined)).toBe(
      false,
    );
  });

  it("keeps good word results and drops bad ones", () => {
    const easy = { solved: 10, hints: 0, timeMs: 5 };
    expect(
      sanitizeGameRecords({
        wordScramble: {
          easy,
          medium: { solved: 11, hints: 0, timeMs: 5 },
          hard: { moves: 3, timeMs: 5 },
        },
      }),
    ).toEqual({
      memory: {},
      tileSlide: {},
      wordScramble: { easy },
      miniSudoku: {},
      goodnightWindows: {},
      pixelPicture: {},
    });
  });

  it("prefers a puzzle with fewer hints, then less time", () => {
    const puzzle = { hints: 1, timeMs: 60_000 };
    expect(isBetterResult(puzzle, undefined)).toBe(true);
    expect(isBetterResult({ hints: 0, timeMs: 90_000 }, puzzle)).toBe(true);
    expect(isBetterResult({ hints: 1, timeMs: 59_000 }, puzzle)).toBe(true);
    expect(isBetterResult({ hints: 2, timeMs: 1 }, puzzle)).toBe(false);
    expect(isBetterResult(puzzle, puzzle)).toBe(false);
  });

  it("keeps good puzzle results and drops bad ones", () => {
    const good = { hints: 0, timeMs: 5 };
    expect(
      sanitizeGameRecords({
        miniSudoku: {
          "4-easy": good,
          "4-harder": { hints: -1, timeMs: 5 },
          "6-easy": { timeMs: 5 },
          "9-easy": good,
        },
      }).miniSudoku,
    ).toEqual({ "4-easy": good });
  });

  it("prefers fewer hints, then fewer moves over par, then less time", () => {
    const lights = { moves: 9, par: 7, hints: 1, timeMs: 60_000 };
    expect(isBetterResult({ ...lights, moves: 30, hints: 0 }, lights)).toBe(
      true,
    );
    // More moves, but only one over par.
    expect(isBetterResult({ ...lights, moves: 11, par: 10 }, lights)).toBe(
      true,
    );
    expect(isBetterResult({ ...lights, moves: 7, par: 4 }, lights)).toBe(false);
    expect(isBetterResult({ ...lights, timeMs: 1 }, lights)).toBe(true);
    expect(isBetterResult(lights, lights)).toBe(false);
  });

  it("keeps good par results and drops impossible ones", () => {
    const good = { moves: 7, par: 7, hints: 0, timeMs: 5 };
    expect(
      sanitizeGameRecords({
        goodnightWindows: {
          easy: good,
          medium: { ...good, moves: 6 },
          hard: { moves: 7, hints: 0, timeMs: 5 },
        },
      }).goodnightWindows,
    ).toEqual({ easy: good });
  });

  it("formats a result with a par", () => {
    const lights = { moves: 9, par: 7, hints: 1, timeMs: 80_000 };
    expect(formatPar(lights)).toBe("Solved in 9\u00a0moves, par\u00a07");
    expect(formatResult(lights)).toBe(
      "9\u00a0moves, par\u00a07, in 1:20 with 1\u00a0hint",
    );
  });

  it("formats a puzzle", () => {
    expect(formatResult({ hints: 0, timeMs: 185_000 })).toBe(
      "3:05 with no\u00a0hints",
    );
    expect(formatResult({ hints: 2, timeMs: 5000 })).toBe(
      "0:05 with 2\u00a0hints",
    );
  });

  it("formats a round of words", () => {
    const words = { solved: 8, hints: 2, timeMs: 185_000 };
    expect(formatResult(words)).toBe(
      "8\u00a0of\u00a010\u00a0words in 3:05, 2\u00a0hints",
    );
    expect(formatResult({ ...words, hints: 1 })).toMatch(/, 1\u00a0hint$/);
    expect(formatResult({ ...words, hints: 0 })).toMatch(/, no\u00a0hints$/);
  });

  it("formats a result", () => {
    expect(formatResult({ moves: 18, timeMs: 102_000 })).toBe(
      "18\u00a0moves in 1:42",
    );
  });
});
