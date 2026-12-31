import { describe, expect, it } from "vitest";

import { PIXEL_PICTURES } from "@/data/pixel-pictures";
import {
  PIXEL_LEVEL_INFO,
  clueLabel,
  clueOf,
  cluesOf,
  createPixelGame,
  findMistakes,
  finishedLines,
  giveHint,
  isSolved,
  nextPicture,
  paintSquares,
  pictureForDay,
  pictureSquares,
  solveByLogic,
  solveLine,
  squareAt,
  squareLabel,
  squaresBetween,
  stateAfter,
  type Clue,
  type PixelGame,
} from "@/lib/games/pixel-picture";
import { seededRandom } from "@/lib/games/random";
import { PIXEL_LEVELS, type PixelPicture } from "@/types/games";

const LIBRARY = PIXEL_LEVELS.flatMap((level) =>
  PIXEL_PICTURES[level].map((picture) => ({
    name: `${level} ${picture.id}`,
    level,
    picture,
  })),
);

const bits = (text: string) => [...text].map((square) => square === "#");

/**
 * Counts the answers of a puzzle, up to 2, by trying every row that fits. It
 * shares nothing with the solver by logic, so it can check it.
 */
function countSolutions(
  rowClues: readonly Clue[],
  columnClues: readonly Clue[],
) {
  const size = rowClues.length;
  const lines = Array.from({ length: 2 ** size }, (_, mask) =>
    Array.from({ length: size }, (_, bit) => (mask & (1 << bit)) !== 0),
  );
  const same = (a: Clue, b: Clue) => a.join() === b.join();
  const choices = rowClues.map((clue) =>
    lines.filter((line) => same(clueOf(line), clue)),
  );
  /** Whether the runs so far can still become the whole clue. */
  const canGrow = (sofar: boolean[], clue: Clue) => {
    const runs = clueOf(sofar);
    const open = sofar.at(-1) === true;
    return (
      runs.length <= clue.length &&
      runs.every((run, index) =>
        open && index === runs.length - 1
          ? run <= clue[index]
          : run === clue[index],
      )
    );
  };
  let found = 0;
  const visit = (rows: boolean[][]) => {
    if (found > 1) {
      return;
    }
    const columns = columnClues.map((_, column) =>
      rows.map((row) => row[column]),
    );
    if (rows.length === size) {
      found += columns.every((line, index) =>
        same(clueOf(line), columnClues[index]),
      )
        ? 1
        : 0;
    } else if (
      columns.every((line, index) => canGrow(line, columnClues[index]))
    ) {
      choices[rows.length].forEach((row) => visit([...rows, row]));
    }
  };
  visit([]);
  return found;
}

describe("the picture library", () => {
  it("has about 30 pictures, each with its own id, title and drawing", () => {
    expect(LIBRARY.length).toBeGreaterThanOrEqual(30);
    for (const level of PIXEL_LEVELS) {
      expect(PIXEL_PICTURES[level].length).toBeGreaterThanOrEqual(10);
    }
    for (const part of [
      ({ id }: PixelPicture) => id,
      ({ title }: PixelPicture) => title,
      ({ rows }: PixelPicture) => rows.join("/"),
    ]) {
      expect(new Set(LIBRARY.map(({ picture }) => part(picture))).size).toBe(
        LIBRARY.length,
      );
    }
  });

  it.each(LIBRARY)(
    "$name is drawn at the size of its level",
    ({ level, picture }) => {
      const { size } = PIXEL_LEVEL_INFO[level];
      expect(picture.id).toMatch(/^[a-z]+(?:-[a-z]+)*$/);
      expect(picture.title).toMatch(/^[A-Z]/);
      expect(picture.rows).toHaveLength(size);
      for (const row of picture.rows) {
        expect(row).toMatch(new RegExp(`^[#.]{${size}}$`));
      }
      // The board has room for 4 numbers beside a line, and 3 large ones on Easy.
      const { rows, columns } = cluesOf(pictureSquares(picture), size);
      const longest = Math.max(
        ...[...rows, ...columns].map((clue) => clue.length),
      );
      expect(longest).toBeLessThanOrEqual(level === "easy" ? 3 : 4);
    },
  );

  it.each(LIBRARY)("$name is solved by logic alone", ({ level, picture }) => {
    const solution = pictureSquares(picture);
    const { rows, columns } = cluesOf(solution, PIXEL_LEVEL_INFO[level].size);
    expect(solveByLogic(rows, columns)).toEqual(solution);
  });

  it.each(LIBRARY)("$name has exactly one solution", ({ level, picture }) => {
    const { rows, columns } = cluesOf(
      pictureSquares(picture),
      PIXEL_LEVEL_INFO[level].size,
    );
    expect(countSolutions(rows, columns)).toBe(1);
  });
});

describe("clues and the solver", () => {
  it.each([
    [".....", []],
    ["#####", [5]],
    ["##.#.", [2, 1]],
    ["#.#.#", [1, 1, 1]],
  ])("reads %s as %j", (line, clue) => {
    expect(clueOf(bits(line))).toEqual(clue);
  });

  it("finds what every way to place the runs has in common", () => {
    const blank = Array(5).fill(null);
    expect(solveLine(blank, [4])).toEqual([null, true, true, true, null]);
    expect(solveLine(blank, [2, 2])).toEqual(bits("##.##"));
    expect(solveLine(blank, [])).toEqual(bits("....."));
    expect(solveLine([null, false, null, null, null], [3])).toEqual(
      bits("..###"),
    );
    expect(solveLine([null, null, false, null, null], [3])).toBeNull();
  });

  it("does not guess when there are two answers", () => {
    const two = [[1], [1]];
    expect(solveByLogic(two, two)).toEqual([null, null, null, null]);
    expect(countSolutions(two, two)).toBe(2);
    expect(solveByLogic([[2], [2]], [[], [2]])).toBeNull();
  });
});

describe("picking pictures", () => {
  it.each(PIXEL_LEVELS)(
    "shows every %s picture before one comes back",
    (level) => {
      const random = seededRandom(level);
      const count = PIXEL_PICTURES[level].length;
      // Pictures seen at another level stay seen.
      let seen = ["another"];
      const shown = Array.from({ length: count * 3 }, () => {
        const next = nextPicture(level, seen, random);
        seen = next.seen;
        return next.picture.id;
      });
      for (const start of [0, count, count * 2]) {
        expect(new Set(shown.slice(start, start + count)).size).toBe(count);
      }
      shown.slice(1).forEach((id, index) => expect(id).not.toBe(shown[index]));
      expect(seen).toContain("another");
      expect(seen).toHaveLength(count + 1);
    },
  );

  it("copes with a random number of 1", () => {
    expect(nextPicture("easy", [], () => 1).picture).toBe(
      PIXEL_PICTURES.easy.at(-1),
    );
  });

  it("gives each week's daily puzzle another picture", () => {
    const sundays = PIXEL_PICTURES.medium.map((_, week) =>
      new Date(Date.UTC(2027, 0, 3 + week * 7)).toISOString().slice(0, 10),
    );
    const ids = sundays.map((day) => pictureForDay("medium", day).id);
    expect(new Set(ids).size).toBe(PIXEL_PICTURES.medium.length);
    expect(pictureForDay("medium", sundays[0]).id).toBe(ids[0]);
  });
});

describe("playing", () => {
  const heart = PIXEL_PICTURES.easy[0];
  const start = createPixelGame("easy", heart);
  const inside = start.solution.flatMap((filled, index) =>
    filled ? [index] : [],
  );
  const fill = (game: PixelGame, ...indexes: number[]) =>
    paintSquares(game, indexes, "blank", "filled");

  it("starts blank, with clues from the picture", () => {
    expect(new Set(start.squares)).toEqual(new Set(["blank"]));
    expect(start.rowClues).toEqual([[1, 1], [5], [5], [3], [1]]);
    expect(start.columnClues).toEqual([[2], [4], [4], [4], [2]]);
  });

  it("fills, marks and takes back", () => {
    expect(stateAfter("blank", "fill")).toBe("filled");
    expect(stateAfter("filled", "fill")).toBe("blank");
    expect(stateAfter("marked", "fill")).toBe("filled");
    expect(stateAfter("blank", "mark")).toBe("marked");
    expect(stateAfter("marked", "mark")).toBe("blank");
    expect(stateAfter("filled", "mark")).toBe("marked");
  });

  it("only changes squares that are like the first one of a drag", () => {
    const marked = paintSquares(start, [1], "blank", "marked");
    const dragged = fill(marked, 0, 1, 2);
    expect(dragged.squares.slice(0, 4)).toEqual([
      "filled",
      "marked",
      "filled",
      "blank",
    ]);
    expect(fill(dragged, 0, 1, 2)).toBe(dragged);
  });

  it("is won when the filled squares are the picture, whatever is marked", () => {
    const marked = paintSquares(start, [0, 2], "blank", "marked");
    const almost = fill(marked, ...inside.slice(1));
    expect(isSolved(almost)).toBe(false);
    expect(isSolved(fill(almost, 4))).toBe(false);
    const won = fill(almost, inside[0]);
    expect(isSolved(won)).toBe(true);
    expect(fill(won, 4)).toBe(won);
    expect(giveHint(won, 0)).toBe(won);
  });

  it("finishes a line only when it is complete and correct", () => {
    expect(finishedLines(fill(start, 1)).rows[0]).toBe(false);
    // The right clue in the wrong place does not count.
    expect(finishedLines(fill(start, 0, 2)).rows[0]).toBe(false);
    const row = finishedLines(fill(start, 1, 3));
    expect(row.rows).toEqual([true, false, false, false, false]);
    expect(row.columns).not.toContain(true);
  });

  it("finds wrong fills and wrong marks", () => {
    const game = paintSquares(fill(start, 0, 1), [2, 3], "blank", "marked");
    expect(findMistakes(game)).toEqual(new Set([0, 3]));
  });

  it("hints at the selected square, then at the first missing one", () => {
    const first = giveHint(start, 7);
    expect(first.hinted).toEqual([7]);
    expect(first.squares[7]).toBe("filled");
    // Square 0 is not in the picture; 1 is the first that is.
    expect(giveHint(first, 0).hinted).toEqual([7, 1]);
    expect(paintSquares(first, [7], "filled", "blank")).toBe(first);
  });

  it("takes away a wrong square when nothing is missing", () => {
    const extra = fill(start, 0, ...inside);
    const game = giveHint(extra, 0);
    expect(game.squares[0]).toBe("marked");
    expect(isSolved(game)).toBe(true);
  });

  it.each(PIXEL_LEVELS)("can be solved with hints alone on %s", (level) => {
    let game = createPixelGame(level, PIXEL_PICTURES[level][0]);
    while (!isSolved(game)) {
      game = giveHint(game, 0);
    }
    expect(game.hinted).toHaveLength(game.solution.filter(Boolean).length);
  });

  it("finds squares under a finger, also when it moves fast", () => {
    expect(squareAt(0, 0, 100, 100, 5)).toBe(0);
    expect(squareAt(99, 45, 100, 100, 5)).toBe(14);
    expect(squareAt(100, 45, 100, 100, 5)).toBeNull();
    expect(squareAt(5, -1, 100, 100, 5)).toBeNull();
    expect(squaresBetween(3, 3, 5)).toEqual([3, 3]);
    expect(squaresBetween(0, 4, 5)).toEqual([0, 1, 2, 3, 4]);
    expect(squaresBetween(22, 2, 5)).toEqual([22, 17, 12, 7, 2]);
    expect(squaresBetween(0, 24, 5)).toEqual([0, 6, 12, 18, 24]);
  });

  it("describes squares and clues", () => {
    const game = giveHint(paintSquares(start, [14], "blank", "marked"), 1);
    expect(squareLabel(game, 0, false)).toBe("Row 1, column 1, blank");
    expect(squareLabel(game, 14, true)).toBe(
      "Row 3, column 5, marked empty, mistake",
    );
    expect(squareLabel(game, 1, false)).toBe("Row 1, column 2, filled, hint");
    expect(clueLabel("Row", 2, [2, 1], false)).toBe("Row 3: 2, 1");
    expect(clueLabel("Column", 0, [], true)).toBe("Column 1: 0, done");
  });
});
