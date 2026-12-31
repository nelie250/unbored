import { describe, expect, it } from "vitest";

import { formatPlay, levelLabel } from "@/lib/games/play";
import { sanitizeGamePlay } from "@/lib/games/records";
import { GAME_LEVELS, type GameKey, type GamePlay } from "@/types/games";

const PLAYS: [string, GamePlay][] = [
  [
    "Memory Match · Easy · 8\u00a0moves",
    { game: "memory", level: "easy", result: { moves: 8, timeMs: 1000 } },
  ],
  [
    "Tile Slide · Medium · 1\u00a0move",
    { game: "tileSlide", level: "normal", result: { moves: 1, timeMs: 1000 } },
  ],
  [
    "Word Scramble · Medium · 0\u00a0of\u00a010\u00a0words",
    {
      game: "wordScramble",
      level: "medium",
      result: { solved: 0, hints: 0, timeMs: 1000 },
    },
  ],
  [
    "Mini Sudoku · 6 by 6 Hard · 2\u00a0hints",
    {
      game: "miniSudoku",
      level: "6-harder",
      result: { hints: 2, timeMs: 1000 },
    },
  ],
  [
    "Goodnight Windows · Hard · 2\u00a0over\u00a0par",
    {
      game: "goodnightWindows",
      level: "hard",
      result: { moves: 9, par: 7, hints: 0, timeMs: 1000 },
    },
  ],
  [
    "Goodnight Windows · Easy · on\u00a0par, 1\u00a0hint",
    {
      game: "goodnightWindows",
      level: "easy",
      result: { moves: 4, par: 4, hints: 1, timeMs: 1000 },
    },
  ],
  [
    "Pixel Picture · Medium · no\u00a0hints",
    {
      game: "pixelPicture",
      level: "medium",
      result: { hints: 0, timeMs: 1000 },
    },
  ],
];

describe("formatPlay", () => {
  it.each(PLAYS)("says %s", (text, play) => {
    expect(formatPlay(play)).toBe(text);
  });

  it("has a label for every level", () => {
    for (const game of Object.keys(GAME_LEVELS) as GameKey[]) {
      for (const level of GAME_LEVELS[game]) {
        expect(levelLabel({ game, level })).toMatch(/^[A-Z0-9]/);
      }
    }
  });
});

describe("sanitizeGamePlay", () => {
  it.each(PLAYS)("keeps %s", (_, play) => {
    expect(sanitizeGamePlay(JSON.parse(JSON.stringify(play)))).toEqual(play);
  });

  it("drops unknown fields", () => {
    const [, play] = PLAYS[0];
    expect(
      sanitizeGamePlay({ ...play, extra: 1, result: { ...play.result, x: 1 } }),
    ).toEqual(play);
  });

  it.each([
    ["nothing", undefined],
    ["an unknown game", { ...PLAYS[0][1], game: "chess" }],
    ["a name every object has", { ...PLAYS[0][1], game: "toString" }],
    ["another game's level", { ...PLAYS[0][1], level: "6-harder" }],
    ["another game's result", { ...PLAYS[0][1], result: PLAYS[3][1].result }],
    ["no result", { ...PLAYS[0][1], result: null }],
  ])("refuses %s", (_, value) => {
    expect(sanitizeGamePlay(value)).toBeNull();
  });
});
