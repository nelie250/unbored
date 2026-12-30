import { describe, expect, it } from "vitest";

import {
  EMPTY,
  SUDOKU_LEVEL_INFO,
  cellLabel,
  countSolutions,
  createSudokuGame,
  findConflicts,
  generateSolution,
  giveHint,
  hintCell,
  isFull,
  isSolved,
  lockReason,
  setNumber,
  type SudokuGame,
} from "@/lib/games/sudoku";
import { SUDOKU_LEVELS } from "@/types/games";

/** A small repeatable random source. */
function seeded(seed: number): () => number {
  let state = seed + 1;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

const FOUR = SUDOKU_LEVEL_INFO["4-easy"].layout;
const SIX = SUDOKU_LEVEL_INFO["6-easy"].layout;

// prettier-ignore
const SOLUTION = [
  1, 2, 3, 4,
  3, 4, 1, 2,
  2, 1, 4, 3,
  4, 3, 2, 1,
];

/** The first row is open; everything else is given. */
function openRow(): SudokuGame {
  const start = SOLUTION.map((number, index) => (index < 4 ? EMPTY : number));
  return {
    level: "4-easy",
    start,
    solution: SOLUTION,
    cells: start,
    hinted: [],
  };
}

/** The numbers of every row, column and box, worked out separately. */
function groups(cells: readonly number[], rows: number, columns: number) {
  const size = rows * columns;
  const lines = Array.from({ length: size }, (_, line) => line);
  return lines.flatMap((line) => [
    lines.map((cell) => cells[line * size + cell]),
    lines.map((cell) => cells[cell * size + line]),
    lines.map((cell) => {
      const top = Math.floor(line / rows) * rows;
      const left = (line % rows) * columns;
      return cells[
        (top + Math.floor(cell / columns)) * size + left + (cell % columns)
      ];
    }),
  ]);
}

describe("solver", () => {
  it("counts none, one, or stops at the limit", () => {
    expect(countSolutions(SOLUTION, FOUR)).toBe(1);
    expect(countSolutions(openRow().start, FOUR)).toBe(1);
    const empty = SOLUTION.map(() => EMPTY);
    expect(countSolutions(empty, FOUR)).toBe(2);
    // The known number of 4 by 4 grids shows that nothing is missed.
    expect(countSolutions(empty, FOUR, Infinity)).toBe(288);

    const repeated = [1, 1, ...empty.slice(2)];
    expect(countSolutions(repeated, FOUR)).toBe(0);
    // No repeat yet, but nothing fits in the last cell of the first row.
    const stuck = [1, 2, 3, 0, 0, 0, 0, 4, ...empty.slice(8)];
    expect(countSolutions(stuck, FOUR)).toBe(0);
  });

  it("finds a second solution", () => {
    // 1 and 2 can swap in these four cells.
    const start = [...SOLUTION];
    for (const index of [0, 1, 8, 9]) {
      start[index] = EMPTY;
    }
    expect(countSolutions(start, FOUR)).toBe(2);
  });
});

describe("conflicts", () => {
  it("finds repeats in a row, a column and a box, and no others", () => {
    const at = (...indexes: number[]) =>
      SOLUTION.map((_, index) => (indexes.includes(index) ? 1 : EMPTY));
    expect([...findConflicts(at(0, 3), FOUR)]).toEqual([0, 3]);
    expect([...findConflicts(at(0, 12), FOUR)]).toEqual([0, 12]);
    expect([...findConflicts(at(0, 5), FOUR)]).toEqual([0, 5]);
    expect([...findConflicts(at(0, 6), FOUR)]).toEqual([]);
    expect([...findConflicts(SOLUTION, FOUR)]).toEqual([]);
  });

  it("uses boxes of 2 rows and 3 columns on 6 by 6", () => {
    const at = (...indexes: number[]) =>
      Array.from({ length: 36 }, (_, index) =>
        indexes.includes(index) ? 1 : EMPTY,
      );
    expect(findConflicts(at(0, 8), SIX).size).toBe(2);
    expect(findConflicts(at(0, 9), SIX).size).toBe(0);
    expect(findConflicts(at(0, 13), SIX).size).toBe(0);
  });
});

// Hundreds of puzzles, so allow for a busy computer.
describe("generated puzzles", { timeout: 20_000 }, () => {
  it.each(SUDOKU_LEVELS)(
    "%s has exactly one solution, the stored one",
    (level) => {
      const { layout, givens } = SUDOKU_LEVEL_INFO[level];
      const { size, boxRows, boxColumns } = layout;
      const numbers = Array.from({ length: size }, (_, index) => index + 1);
      const puzzles = new Set<string>();
      for (let seed = 0; seed < 200; seed += 1) {
        const { start, solution, cells } = createSudokuGame(
          level,
          seeded(seed),
        );
        for (const group of groups(solution, boxRows, boxColumns)) {
          expect(group.sort()).toEqual(numbers);
        }
        // One solution, and the stored one fits the starting numbers.
        expect(countSolutions(start, layout)).toBe(1);
        expect(
          start.every(
            (number, index) => number === EMPTY || number === solution[index],
          ),
        ).toBe(true);
        expect(findConflicts(start, layout).size).toBe(0);
        expect(cells).toEqual(start);
        expect(start.filter(Boolean).length).toBeGreaterThanOrEqual(givens);
        puzzles.add(start.join(""));
      }
      expect(puzzles.size).toBeGreaterThan(190);
    },
  );

  it.each([
    ["4-easy", "4-harder"],
    ["6-easy", "6-harder"],
  ] as const)("%s always starts with more numbers than %s", (easy, harder) => {
    const count = (level: typeof easy | typeof harder, seed: number) =>
      createSudokuGame(level, seeded(seed)).start.filter(Boolean).length;
    for (let seed = 0; seed < 200; seed += 1) {
      expect(count(easy, seed)).toBe(SUDOKU_LEVEL_INFO[easy].givens);
      expect(count(harder, seed)).toBeLessThan(count(easy, seed));
    }
  });

  it("is fast: well under 100 ms for a puzzle", () => {
    const rounds = 50;
    const before = performance.now();
    for (let seed = 0; seed < rounds; seed += 1) {
      createSudokuGame("6-harder", seeded(seed));
    }
    expect((performance.now() - before) / rounds).toBeLessThan(100);
  });

  it("gives the same puzzle for the same seed", () => {
    expect(createSudokuGame("6-harder", seeded(3))).toEqual(
      createSudokuGame("6-harder", seeded(3)),
    );
  });

  it("copes with the ends of the random range", () => {
    for (const random of [() => 0, () => 0.999999]) {
      expect(findConflicts(generateSolution(SIX, random), SIX).size).toBe(0);
    }
  });
});

describe("playing", () => {
  it("writes, changes and clears a number", () => {
    const game = openRow();
    const written = setNumber(game, 0, 3);
    expect(written.cells[0]).toBe(3);
    expect(game.cells[0]).toBe(EMPTY);
    expect(setNumber(written, 0, 3)).toBe(written);
    expect(setNumber(written, 0, 2).cells[0]).toBe(2);
    expect(setNumber(written, 0, EMPTY).cells[0]).toBe(EMPTY);
    for (const number of [-1, 5, 1.5]) {
      expect(setNumber(game, 0, number)).toBe(game);
    }
  });

  it("locks starting numbers", () => {
    const game = openRow();
    expect(lockReason(game, 4)).toBe("given");
    expect(setNumber(game, 4, 1)).toBe(game);
    expect(setNumber(game, 4, EMPTY)).toBe(game);
  });

  it("is won only when the grid is full and correct", () => {
    const fill = (numbers: number[]) =>
      numbers.reduce(
        (game, number, index) => setNumber(game, index, number),
        openRow(),
      );
    expect(isSolved(fill([1, 2, 3]))).toBe(false);
    const wrong = fill([2, 1, 3, 4]);
    expect(isFull(wrong)).toBe(true);
    expect(isSolved(wrong)).toBe(false);
    const won = fill([1, 2, 3, 4]);
    expect(isSolved(won)).toBe(true);
    expect(setNumber(won, 0, 2)).toBe(won);
    expect(giveHint(won, 0)).toBe(won);
  });

  it("hints the selected cell, then an empty one, then a wrong one", () => {
    let game = setNumber(openRow(), 1, 4);
    expect(hintCell(game, 2)).toBe(2);
    expect(hintCell(game, 1)).toBe(1);
    expect(hintCell(game, 9)).toBe(0);
    game = giveHint(game, 2);
    expect(game.cells[2]).toBe(3);
    expect(game.hinted).toEqual([2]);
    expect(lockReason(game, 2)).toBe("hint");
    expect(setNumber(game, 2, 1)).toBe(game);

    game = giveHint(giveHint(game, 2), 2);
    expect(game.cells.slice(0, 4)).toEqual([1, 4, 3, 4]);
    game = giveHint(game, 2);
    expect(isSolved(game)).toBe(true);
    expect(game.hinted).toHaveLength(4);
  });

  it("labels cells for screen readers", () => {
    const game = giveHint(setNumber(openRow(), 1, 4), 0);
    expect(cellLabel(game, 0, false)).toBe("Row 1, column 1, 1, hint");
    expect(cellLabel(game, 1, true)).toBe("Row 1, column 2, 4, conflict");
    expect(cellLabel(game, 2, false)).toBe("Row 1, column 3, empty");
    expect(cellLabel(game, 4, false)).toBe("Row 2, column 1, 3, given");
  });
});
