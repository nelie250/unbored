import { shuffle, type RandomSource } from "@/lib/games/shuffle";
import type { SudokuLevel } from "@/types/games";

/** A cell without a number. */
export const EMPTY = 0;

export interface SudokuLayout {
  /** Rows, columns, and numbers to use. */
  size: number;
  boxRows: number;
  boxColumns: number;
}

const FOUR: SudokuLayout = { size: 4, boxRows: 2, boxColumns: 2 };
const SIX: SudokuLayout = { size: 6, boxRows: 2, boxColumns: 3 };

export interface SudokuLevelInfo {
  label: string;
  layout: SudokuLayout;
  /**
   * How many starting numbers to aim for. A few puzzles keep more, when taking
   * away any other number would allow a second solution.
   */
  givens: number;
}

export const SUDOKU_LEVEL_INFO: Record<SudokuLevel, SudokuLevelInfo> = {
  // The ids are older than the labels. Saved results use them, so they stay.
  "4-easy": { label: "4 by 4 Easy", layout: FOUR, givens: 8 },
  "4-harder": { label: "4 by 4 Hard", layout: FOUR, givens: 5 },
  "6-easy": { label: "6 by 6 Easy", layout: SIX, givens: 20 },
  "6-harder": { label: "6 by 6 Hard", layout: SIX, givens: 12 },
};

/** Cells in reading order. */
export type SudokuCells = readonly number[];

export interface SudokuGame {
  level: SudokuLevel;
  /** The starting numbers. */
  start: SudokuCells;
  solution: SudokuCells;
  cells: SudokuCells;
  /** Cells filled by a hint. They are right, so they are locked too. */
  hinted: readonly number[];
}

/** The cells that share a row, column or box with each cell. */
function findPeers({ size, boxRows, boxColumns }: SudokuLayout): number[][] {
  const cells = Array.from({ length: size * size }, (_, index) => {
    const row = Math.floor(index / size);
    const column = index % size;
    const box =
      Math.floor(row / boxRows) * boxRows + Math.floor(column / boxColumns);
    return { row, column, box };
  });
  return cells.map((cell, index) =>
    cells.flatMap((other, otherIndex) =>
      otherIndex !== index &&
      (other.row === cell.row ||
        other.column === cell.column ||
        other.box === cell.box)
        ? [otherIndex]
        : [],
    ),
  );
}

const PEERS = new Map([FOUR, SIX].map((layout) => [layout, findPeers(layout)]));

function peersOf(layout: SudokuLayout): number[][] {
  return PEERS.get(layout) ?? findPeers(layout);
}

/** The numbers that fit in a cell right now. */
function candidates(
  cells: SudokuCells,
  index: number,
  size: number,
  peers: number[][],
): number[] {
  const used = new Set(peers[index].map((peer) => cells[peer]));
  return Array.from({ length: size }, (_, number) => number + 1).filter(
    (number) => !used.has(number),
  );
}

/** Every cell whose number appears again in its row, column or box. */
export function findConflicts(
  cells: SudokuCells,
  layout: SudokuLayout,
): ReadonlySet<number> {
  const peers = peersOf(layout);
  return new Set(
    cells.flatMap((number, index) =>
      number !== EMPTY && peers[index].some((peer) => cells[peer] === number)
        ? [index]
        : [],
    ),
  );
}

/** Counts solutions, but stops at `limit`: 2 is enough to know it is not one. */
export function countSolutions(
  start: SudokuCells,
  layout: SudokuLayout,
  limit = 2,
): number {
  if (findConflicts(start, layout).size > 0) {
    return 0;
  }
  const peers = peersOf(layout);
  const cells = [...start];

  function count(stillWanted: number): number {
    // The cell with the fewest choices keeps the search short.
    let best: { index: number; numbers: number[] } | null = null;
    for (let index = 0; index < cells.length; index += 1) {
      if (cells[index] === EMPTY) {
        const numbers = candidates(cells, index, layout.size, peers);
        if (best === null || numbers.length < best.numbers.length) {
          best = { index, numbers };
        }
      }
    }
    if (best === null) {
      return 1;
    }
    let found = 0;
    for (const number of best.numbers) {
      cells[best.index] = number;
      found += count(stillWanted - found);
      if (found >= stillWanted) {
        break;
      }
    }
    cells[best.index] = EMPTY;
    return found;
  }

  return count(limit);
}

/** Fills an empty grid, trying the numbers for each cell in a random order. */
export function generateSolution(
  layout: SudokuLayout,
  random: RandomSource,
): SudokuCells {
  const peers = peersOf(layout);
  const cells = Array.from({ length: layout.size ** 2 }, () => EMPTY);

  function fill(index: number): boolean {
    if (index === cells.length) {
      return true;
    }
    const numbers = candidates(cells, index, layout.size, peers);
    for (const number of shuffle(numbers, random)) {
      cells[index] = number;
      if (fill(index + 1)) {
        return true;
      }
    }
    cells[index] = EMPTY;
    return false;
  }

  fill(0);
  return cells;
}

/** Takes numbers away one by one while exactly one solution is left. */
export function removeNumbers(
  solution: SudokuCells,
  layout: SudokuLayout,
  givens: number,
  random: RandomSource,
): SudokuCells {
  const cells = [...solution];
  let left = cells.length;
  for (const index of shuffle([...cells.keys()], random)) {
    if (left <= givens) {
      break;
    }
    cells[index] = EMPTY;
    if (countSolutions(cells, layout) === 1) {
      left -= 1;
    } else {
      cells[index] = solution[index];
    }
  }
  return cells;
}

export function createSudokuGame(
  level: SudokuLevel,
  random: RandomSource,
): SudokuGame {
  const { layout, givens } = SUDOKU_LEVEL_INFO[level];
  const solution = generateSolution(layout, random);
  const start = removeNumbers(solution, layout, givens, random);
  return { level, start, solution, cells: start, hinted: [] };
}

/** The same puzzle from the start. */
export function restartSudoku(game: SudokuGame): SudokuGame {
  return { ...game, cells: game.start, hinted: [] };
}

export function isFull(game: SudokuGame): boolean {
  return !game.cells.includes(EMPTY);
}

/** Full and correct. There is one solution, so it is enough to compare. */
export function isSolved({ cells, solution }: SudokuGame): boolean {
  return cells.every((number, index) => number === solution[index]);
}

export type LockReason = "given" | "hint";

/** Why a cell cannot be changed, or null when it can. */
export function lockReason(game: SudokuGame, index: number): LockReason | null {
  if (game.start[index] !== EMPTY) {
    return "given";
  }
  return game.hinted.includes(index) ? "hint" : null;
}

/** Writes a number, or clears the cell with `EMPTY`. Locked cells stay. */
export function setNumber(
  game: SudokuGame,
  index: number,
  number: number,
): SudokuGame {
  const { size } = SUDOKU_LEVEL_INFO[game.level].layout;
  if (
    isSolved(game) ||
    lockReason(game, index) !== null ||
    !Number.isInteger(number) ||
    number < EMPTY ||
    number > size ||
    game.cells[index] === number
  ) {
    return game;
  }
  return {
    ...game,
    cells: game.cells.map((old, cell) => (cell === index ? number : old)),
  };
}

/**
 * The cell a hint should fill: the selected one unless it is already right,
 * then the first empty one, then the first wrong one.
 */
export function hintCell(game: SudokuGame, selected: number): number | null {
  const { cells, solution } = game;
  if (isSolved(game)) {
    return null;
  }
  if (cells[selected] !== solution[selected]) {
    return selected;
  }
  const empty = cells.indexOf(EMPTY);
  return empty >= 0
    ? empty
    : cells.findIndex((number, index) => number !== solution[index]);
}

/** Fills one cell with its right number and locks it. */
export function giveHint(game: SudokuGame, selected: number): SudokuGame {
  const index = hintCell(game, selected);
  if (index === null) {
    return game;
  }
  return {
    ...setNumber(game, index, game.solution[index]),
    hinted: [...game.hinted, index],
  };
}

/** "Row 2, column 3" */
export function cellPlace(game: SudokuGame, index: number): string {
  const { size } = SUDOKU_LEVEL_INFO[game.level].layout;
  return `Row ${Math.floor(index / size) + 1}, column ${(index % size) + 1}`;
}

/** "Row 1, column 1, 4, given" */
export function cellLabel(
  game: SudokuGame,
  index: number,
  conflict: boolean,
): string {
  const number = game.cells[index];
  return [
    cellPlace(game, index),
    number === EMPTY ? "empty" : number,
    lockReason(game, index),
    conflict ? "conflict" : null,
  ]
    .filter((part) => part !== null)
    .join(", ");
}
