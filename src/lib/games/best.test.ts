import { describe, expect, it } from "vitest";

import { bestBadge } from "@/lib/games/best";
import { EMPTY_GAME_RECORDS, sanitizeGameRecords } from "@/lib/games/records";
import { plainSpaces } from "@/lib/text";
import type { GameKey } from "@/types/games";

function badge(saved: unknown, game: GameKey) {
  const best = bestBadge(sanitizeGameRecords(saved), game);
  return (
    best && {
      text: plainSpaces(best.text),
      description: plainSpaces(best.description),
    }
  );
}

describe("bestBadge", () => {
  it("is not there for a game without a best", () => {
    expect(bestBadge(EMPTY_GAME_RECORDS, "memory")).toBeNull();
  });

  it.each([null, "nonsense", [], { memory: { easy: { moves: -1 } } }])(
    "is not there for data that makes no sense: %j",
    (saved) => {
      expect(badge(saved, "memory")).toBeNull();
    },
  );

  it.each([
    ["memory", "easy", { moves: 18, timeMs: 42_000 }, "Best 18 moves"],
    ["tileSlide", "normal", { moves: 1, timeMs: 42_000 }, "Best 1 move"],
    [
      "wordScramble",
      "easy",
      { solved: 8, hints: 1, timeMs: 185_000 },
      "Best 8/10 words",
    ],
    ["miniSudoku", "6-easy", { hints: 0, timeMs: 102_000 }, "Best 1:42"],
    ["pixelPicture", "hard", { hints: 2, timeMs: 61_000 }, "Best 1:01"],
    [
      "goodnightWindows",
      "hard",
      { moves: 9, par: 8, hints: 0, timeMs: 83_000 },
      "Best +1 over par",
    ],
    [
      "goodnightWindows",
      "easy",
      { moves: 4, par: 4, hints: 0, timeMs: 83_000 },
      "Best on par",
    ],
  ] as const)("says what counts in %s", (game, level, result, text) => {
    expect(badge({ [game]: { [level]: result } }, game)?.text).toBe(text);
  });

  it("takes the hardest level that was finished, and names it", () => {
    const saved = {
      memory: {
        easy: { moves: 8, timeMs: 20_000 },
        medium: { moves: 18, timeMs: 102_000 },
      },
    };
    expect(badge(saved, "memory")).toEqual({
      text: "Best 18 moves",
      description: "Best on Medium: 18 moves in 1:42",
    });
  });
});
