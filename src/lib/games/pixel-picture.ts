import { PIXEL_PICTURES } from "@/data/pixel-pictures";
import { dayNumberFromKey } from "@/lib/calendar";
import type { RandomSource } from "@/lib/games/shuffle";
import type { PixelLevel, PixelPicture } from "@/types/games";

interface PixelLevelInfo {
  label: string;
  /** Squares per row, and rows. */
  size: number;
  /** A thicker line after this many squares helps with counting. */
  group: number;
}

export const PIXEL_LEVEL_INFO: Record<PixelLevel, PixelLevelInfo> = {
  easy: { label: "Easy", size: 5, group: 5 },
  medium: { label: "Medium", size: 8, group: 4 },
  hard: { label: "Hard", size: 10, group: 5 },
};

/** The lengths of the filled runs of a line, in order; none when it is empty. */
export type Clue = readonly number[];

/** "marked" is a square the player knows is empty. */
export type SquareState = "blank" | "filled" | "marked";

/** What a tap does. */
export type PixelTool = "fill" | "mark";

export interface PixelGame {
  level: PixelLevel;
  picture: PixelPicture;
  /** Whether each square belongs to the picture, in reading order. */
  solution: readonly boolean[];
  rowClues: readonly Clue[];
  columnClues: readonly Clue[];
  squares: readonly SquareState[];
  /** Squares set by a hint, which stay as they are; the latest is last. */
  hinted: readonly number[];
}

const range = (count: number) =>
  Array.from({ length: count }, (_, index) => index);

export function clueOf(line: readonly boolean[]): Clue {
  const runs: number[] = [];
  line.forEach((filled, index) => {
    if (filled && line[index - 1]) {
      runs[runs.length - 1] += 1;
    } else if (filled) {
      runs.push(1);
    }
  });
  return runs;
}

export function pictureSquares({ rows }: PixelPicture): boolean[] {
  return rows.flatMap((row) => [...row].map((square) => square === "#"));
}

/** The squares of each row, and of each column. */
function linesOf(size: number) {
  return {
    rows: range(size).map((row) =>
      range(size).map((column) => row * size + column),
    ),
    columns: range(size).map((column) =>
      range(size).map((row) => row * size + column),
    ),
  };
}

export function cluesOf(squares: readonly boolean[], size: number) {
  const { rows, columns } = linesOf(size);
  const clue = (line: number[]) => clueOf(line.map((index) => squares[index]));
  return { rows: rows.map(clue), columns: columns.map(clue) };
}

/** Whether a square is filled, or null while that is not known. */
type Known = boolean | null;

/**
 * What must be true in one line: the squares that are the same in every way to
 * place its runs. Null when the runs do not fit at all.
 */
export function solveLine(line: readonly Known[], clue: Clue): Known[] | null {
  let agreed: Known[] | null = null;

  function place(run: number, start: number, filled: readonly boolean[]) {
    if (run === clue.length) {
      const whole = line.map((_, index) => filled[index] ?? false);
      if (whole.every((value, index) => (line[index] ?? value) === value)) {
        agreed =
          agreed === null
            ? whole
            : agreed.map((value, index) =>
                value === whole[index] ? value : null,
              );
      }
      return;
    }
    for (let first = start; first + clue[run] <= line.length; first += 1) {
      const next = line.map(
        (_, index) =>
          (filled[index] ?? false) ||
          (index >= first && index < first + clue[run]),
      );
      place(run + 1, first + clue[run] + 1, next);
    }
  }

  place(0, 0, []);
  return agreed;
}

/**
 * Solves a puzzle the way a person does, one line at a time and never guessing.
 * Every step is forced, so a full answer is also the only one. Squares that
 * logic cannot decide stay null; the whole answer is null if the clues clash.
 */
export function solveByLogic(
  rowClues: readonly Clue[],
  columnClues: readonly Clue[],
): Known[] | null {
  const size = rowClues.length;
  const { rows, columns } = linesOf(size);
  const lines = [
    ...rows.map((line, index) => ({ line, clue: rowClues[index] })),
    ...columns.map((line, index) => ({ line, clue: columnClues[index] })),
  ];
  const known: Known[] = Array(size * size).fill(null);
  for (let changed = true; changed;) {
    changed = false;
    for (const { line, clue } of lines) {
      const solved = solveLine(
        line.map((index) => known[index]),
        clue,
      );
      if (solved === null) {
        return null;
      }
      for (const [place, index] of line.entries()) {
        if (known[index] !== solved[place]) {
          known[index] = solved[place];
          changed = true;
        }
      }
    }
  }
  return known;
}

/**
 * Picks a picture that has not been seen. When a level is used up it starts
 * again, but not with the picture that was just there.
 */
export function nextPicture(
  level: PixelLevel,
  seen: readonly string[],
  random: RandomSource,
): { picture: PixelPicture; seen: string[] } {
  const all = PIXEL_PICTURES[level];
  const unseen = all.filter(({ id }) => !seen.includes(id));
  const startAgain = unseen.length === 0;
  const last = seen.findLast((id) => all.some((item) => item.id === id));
  const choices = startAgain ? all.filter(({ id }) => id !== last) : unseen;
  const picture =
    choices[
      Math.min(choices.length - 1, Math.floor(random() * choices.length))
    ];
  const kept = startAgain
    ? seen.filter((id) => !all.some((item) => item.id === id))
    : seen;
  return { picture, seen: [...kept, picture.id] };
}

/**
 * The daily puzzle's picture. It comes once a week, and going through the level
 * in order keeps the same picture from coming back within a few weeks.
 */
export function pictureForDay(level: PixelLevel, dayKey: string): PixelPicture {
  const pictures = PIXEL_PICTURES[level];
  const week = Math.floor((dayNumberFromKey(dayKey) ?? 0) / 7);
  return pictures[week % pictures.length];
}

export function createPixelGame(
  level: PixelLevel,
  picture: PixelPicture,
): PixelGame {
  const solution = pictureSquares(picture);
  const { rows, columns } = cluesOf(solution, PIXEL_LEVEL_INFO[level].size);
  return {
    level,
    picture,
    solution,
    rowClues: rows,
    columnClues: columns,
    squares: solution.map(() => "blank"),
    hinted: [],
  };
}

/** The same picture from the start. */
export function restartPixelGame({ level, picture }: PixelGame): PixelGame {
  return createPixelGame(level, picture);
}

/** Solved when the filled squares are the picture; marks do not matter. */
export function isSolved({ solution, squares }: PixelGame): boolean {
  return solution.every(
    (filled, index) => (squares[index] === "filled") === filled,
  );
}

/** What a tap turns a square into; a second tap takes it back. */
export function stateAfter(state: SquareState, tool: PixelTool): SquareState {
  const wanted = tool === "fill" ? "filled" : "marked";
  return state === wanted ? "blank" : wanted;
}

/**
 * Turns every listed square that is `from` into `to`. While dragging, that
 * leaves the squares alone that were already filled or marked.
 */
export function paintSquares(
  game: PixelGame,
  indexes: readonly number[],
  from: SquareState,
  to: SquareState,
): PixelGame {
  const changing = indexes.filter(
    (index) => game.squares[index] === from && !game.hinted.includes(index),
  );
  if (from === to || changing.length === 0 || isSolved(game)) {
    return game;
  }
  return {
    ...game,
    squares: game.squares.map((state, index) =>
      changing.includes(index) ? to : state,
    ),
  };
}

/**
 * Fills one square of the picture: the selected one if it belongs to it, or
 * else the first that is missing. When only wrong squares are left to find, it
 * marks one of those as empty instead.
 */
export function giveHint(game: PixelGame, selected: number): PixelGame {
  const { solution, squares } = game;
  if (isSolved(game)) {
    return game;
  }
  const missing = (index: number) =>
    solution[index] && squares[index] !== "filled";
  const index = missing(selected)
    ? selected
    : squares.findIndex((_, square) => missing(square));
  const target =
    index >= 0
      ? index
      : squares.findIndex(
          (state, square) => state === "filled" && !solution[square],
        );
  return {
    ...game,
    squares: squares.map((state, square) =>
      square !== target ? state : solution[target] ? "filled" : "marked",
    ),
    hinted: [...game.hinted, target],
  };
}

/** Squares filled outside the picture, or marked empty inside it. */
export function findMistakes({
  solution,
  squares,
}: PixelGame): ReadonlySet<number> {
  return new Set(
    range(squares.length).filter(
      (index) => squares[index] === (solution[index] ? "marked" : "filled"),
    ),
  );
}

/** Which rows and columns have exactly the right squares filled. */
export function finishedLines({ level, solution, squares }: PixelGame) {
  const { rows, columns } = linesOf(PIXEL_LEVEL_INFO[level].size);
  const finished = (line: number[]) =>
    line.every((index) => (squares[index] === "filled") === solution[index]);
  return { rows: rows.map(finished), columns: columns.map(finished) };
}

/** The square at a point of the board, or null when it is outside. */
export function squareAt(
  x: number,
  y: number,
  width: number,
  height: number,
  size: number,
): number | null {
  return x >= 0 && y >= 0 && x < width && y < height
    ? Math.floor((y / height) * size) * size + Math.floor((x / width) * size)
    : null;
}

/**
 * The squares on a straight line between two, both included, because a quick
 * drag jumps over some.
 */
export function squaresBetween(
  from: number,
  to: number,
  size: number,
): number[] {
  const [row, column] = [Math.floor(from / size), from % size];
  const down = Math.floor(to / size) - row;
  const across = (to % size) - column;
  const steps = Math.max(Math.abs(down), Math.abs(across), 1);
  return range(steps + 1).map(
    (step) =>
      Math.round(row + (down * step) / steps) * size +
      Math.round(column + (across * step) / steps),
  );
}

/** "Row 2, column 3" */
export function squarePlace(game: PixelGame, index: number): string {
  const { size } = PIXEL_LEVEL_INFO[game.level];
  return `Row ${Math.floor(index / size) + 1}, column ${(index % size) + 1}`;
}

const STATE_NAMES: Record<SquareState, string> = {
  blank: "blank",
  filled: "filled",
  marked: "marked empty",
};

/** "Row 2, column 3, marked empty, hint" */
export function squareLabel(
  game: PixelGame,
  index: number,
  mistake: boolean,
): string {
  const hint = game.hinted.includes(index) ? ", hint" : "";
  return `${squarePlace(game, index)}, ${STATE_NAMES[game.squares[index]]}${hint}${mistake ? ", mistake" : ""}`;
}

/** "Row 3: 2, 1", and "done" once the line is right. */
export function clueLabel(
  line: "Row" | "Column",
  index: number,
  clue: Clue,
  finished: boolean,
): string {
  const runs = clue.length === 0 ? "0" : clue.join(", ");
  return `${line} ${index + 1}: ${runs}${finished ? ", done" : ""}`;
}
