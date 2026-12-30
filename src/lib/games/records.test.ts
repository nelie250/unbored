import { describe, expect, it } from "vitest";

import {
  EMPTY_GAME_RECORDS,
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
    expect(records).toEqual({ memory: { easy: best }, tileSlide: {} });
    expect(EMPTY_GAME_RECORDS).toEqual({ memory: {}, tileSlide: {} });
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
    });
    expect(sanitizeGameRecords(both)).toEqual(both);
  });

  it("loads data saved before Tile Slide existed", () => {
    expect(sanitizeGameRecords({ memory: { hard: best } })).toEqual({
      memory: { hard: best },
      tileSlide: {},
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
    ).toEqual({ memory: { easy: best }, tileSlide: {} });
    expect(
      sanitizeGameRecords({
        memory: { easy: { moves: 3, timeMs: -1 }, hard: { moves: 3 } },
      }),
    ).toEqual(EMPTY_GAME_RECORDS);
  });

  it("formats a result", () => {
    expect(formatResult({ moves: 18, timeMs: 102_000 })).toBe(
      "18 moves in 1:42",
    );
  });
});
