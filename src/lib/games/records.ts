import { formatClock } from "@/lib/games/stopwatch";
import { MIN_SOLVED_WORDS, WORDS_PER_ROUND } from "@/lib/games/word-scramble";
import { together } from "@/lib/text";
import {
  GAME_LEVELS,
  type GameKey,
  type GameLevel,
  type GamePlay,
  type GameRecords,
  type GameResult,
  type GameResults,
  type MovesResult,
  type ParResult,
  type PuzzleResult,
  type WordsResult,
} from "@/types/games";

export const EMPTY_GAME_RECORDS: GameRecords = {
  memory: {},
  tileSlide: {},
  wordScramble: {},
  miniSudoku: {},
  goodnightWindows: {},
  pixelPicture: {},
};

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isCount(
  value: unknown,
  min: number,
  max = Infinity,
): value is number {
  return (
    Number.isInteger(value) && Number(value) >= min && Number(value) <= max
  );
}

export function isTime(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function sanitizeMoves(value: Record<string, unknown>): MovesResult | null {
  const { moves, timeMs } = value;
  return isCount(moves, 1) && isTime(timeMs) ? { moves, timeMs } : null;
}

function sanitizeWords(
  value: Record<string, unknown>,
  minSolved: number,
): WordsResult | null {
  const { solved, hints, timeMs } = value;
  return isCount(solved, minSolved, WORDS_PER_ROUND) &&
    isCount(hints, 0) &&
    isTime(timeMs)
    ? { solved, hints, timeMs }
    : null;
}

function sanitizePuzzle(value: Record<string, unknown>): PuzzleResult | null {
  const { hints, timeMs } = value;
  return isCount(hints, 0) && isTime(timeMs) ? { hints, timeMs } : null;
}

function sanitizePar(value: Record<string, unknown>): ParResult | null {
  const { moves, par, hints, timeMs } = value;
  return isCount(par, 1) &&
    isCount(moves, par) &&
    isCount(hints, 0) &&
    isTime(timeMs)
    ? { moves, par, hints, timeMs }
    : null;
}

function sanitizeLevels<Level extends string, Result extends GameResult>(
  value: unknown,
  levels: readonly Level[],
  sanitizeResult: (value: Record<string, unknown>) => Result | null,
): Partial<Record<Level, Result>> {
  const bests: Partial<Record<Level, Result>> = {};
  if (isRecord(value)) {
    for (const level of levels) {
      const saved = value[level];
      const result = isRecord(saved) ? sanitizeResult(saved) : null;
      if (result) {
        bests[level] = result;
      }
    }
  }
  return bests;
}

/**
 * Turns anything found in storage into valid records. Missing games and sizes
 * fall back to "no best yet", so data saved by an older version keeps working.
 */
export function sanitizeGameRecords(value: unknown): GameRecords {
  const saved = isRecord(value) ? value : {};
  return {
    memory: sanitizeLevels(saved.memory, GAME_LEVELS.memory, sanitizeMoves),
    tileSlide: sanitizeLevels(
      saved.tileSlide,
      GAME_LEVELS.tileSlide,
      sanitizeMoves,
    ),
    wordScramble: sanitizeLevels(
      saved.wordScramble,
      GAME_LEVELS.wordScramble,
      // A round without a word solved is never a best.
      (result) => sanitizeWords(result, 1),
    ),
    miniSudoku: sanitizeLevels(
      saved.miniSudoku,
      GAME_LEVELS.miniSudoku,
      sanitizePuzzle,
    ),
    goodnightWindows: sanitizeLevels(
      saved.goodnightWindows,
      GAME_LEVELS.goodnightWindows,
      sanitizePar,
    ),
    pixelPicture: sanitizeLevels(
      saved.pixelPicture,
      GAME_LEVELS.pixelPicture,
      sanitizePuzzle,
    ),
  };
}

function sanitizeResult(
  game: GameKey,
  value: Record<string, unknown>,
): GameResult | null {
  switch (game) {
    case "memory":
    case "tileSlide":
      return sanitizeMoves(value);
    case "wordScramble":
      return sanitizeWords(value, 0);
    case "miniSudoku":
    case "pixelPicture":
      return sanitizePuzzle(value);
    case "goodnightWindows":
      return sanitizePar(value);
  }
}

function isGameKey(value: unknown): value is GameKey {
  return typeof value === "string" && Object.hasOwn(GAME_LEVELS, value);
}

/** Turns a stored finished game into a valid one, or null if it is not. */
export function sanitizeGamePlay(value: unknown): GamePlay | null {
  if (!isRecord(value) || !isGameKey(value.game) || !isRecord(value.result)) {
    return null;
  }
  const { game } = value;
  const levels: readonly GameLevel<GameKey>[] = GAME_LEVELS[game];
  const level = levels.find((item) => item === value.level);
  const result = sanitizeResult(game, value.result);
  return level && result ? { game, level, result } : null;
}

/** The levels of one game, easiest first. */
export function levelsOf<Key extends GameKey>(
  game: Key,
): readonly GameLevel<Key>[] {
  return GAME_LEVELS[game];
}

/** This level if the game has it, or else its easiest. */
export function levelOf<Key extends GameKey>(
  game: Key,
  value: unknown,
): GameLevel<Key> {
  const levels = levelsOf(game);
  return levels.find((level) => level === value) ?? levels[0];
}

/** The level played last, from anything found in storage. */
export function lastLevelIn<Key extends GameKey>(
  saved: unknown,
  game: Key,
): GameLevel<Key> {
  return levelOf(game, isRecord(saved) ? saved[game] : undefined);
}

/** Everything found in storage, with this game's last level replaced. */
export function withLastLevel<Key extends GameKey>(
  saved: unknown,
  game: Key,
  level: GameLevel<Key>,
): Record<string, unknown> {
  return { ...(isRecord(saved) ? saved : {}), [game]: level };
}

/** The last levels found in storage that still exist. */
export function sanitizeLastLevels(saved: unknown): Record<string, string> {
  const levels: Record<string, string> = {};
  for (const game of Object.keys(GAME_LEVELS) as GameKey[]) {
    const level = isRecord(saved) ? saved[game] : undefined;
    if (levelOf(game, level) === level) {
      levels[game] = levelOf(game, level);
    }
  }
  return levels;
}

/**
 * Whether a game counts as finished, for history, the streaks and the daily
 * puzzle. Only a round of words can end without that, by skipping most of them.
 */
export function isFinished(result: GameResult): boolean {
  return !("solved" in result) || result.solved >= MIN_SOLVED_WORDS;
}

/** What decides a result, most important first; lower is better. */
function ranking(result: GameResult): number[] {
  if ("solved" in result) {
    return [-result.solved, result.hints, result.timeMs];
  }
  if ("par" in result) {
    return [result.hints, result.moves - result.par, result.timeMs];
  }
  return "moves" in result
    ? [result.moves, result.timeMs]
    : [result.hints, result.timeMs];
}

/**
 * Fewer moves win, or more words and then fewer hints, or just fewer hints for
 * a puzzle. With a par, fewer hints come first, because hints lead to par, and
 * then moves over par, because every puzzle has its own. Time decides a draw. A
 * game that does not count as finished is never a best.
 */
export function isBetterResult(
  result: GameResult,
  best: GameResult | undefined,
): boolean {
  if (!isFinished(result)) {
    return false;
  }
  if (best === undefined) {
    return true;
  }
  const bestRanking = ranking(best);
  const difference = ranking(result)
    .map((value, index) => value - bestRanking[index])
    .find((value) => value !== 0);
  return difference !== undefined && difference < 0;
}

/** Returns records with the result added if it is a new best. */
export function withResult<Key extends GameKey>(
  records: GameRecords,
  game: Key,
  level: GameLevel<Key>,
  result: GameResults[Key],
): GameRecords {
  const bests: Partial<Record<GameLevel<Key>, GameResults[Key]>> =
    records[game];
  return isBetterResult(result, bests[level])
    ? { ...records, [game]: { ...bests, [level]: result } }
    : records;
}

export function formatHints(hints: number): string {
  return hints === 0
    ? together("no", "hints")
    : together(hints, hints === 1 ? "hint" : "hints");
}

export function formatMoves(moves: number): string {
  return together(moves, moves === 1 ? "move" : "moves");
}

/** "8 of 10 words" */
export function formatWords(solved: number): string {
  return together(solved, "of", WORDS_PER_ROUND, "words");
}

/** "Solved in 9 moves, par 7" */
export function formatPar({
  moves,
  par,
}: Pick<ParResult, "moves" | "par">): string {
  return `Solved in ${formatMoves(moves)}, ${together("par", par)}`;
}

/** "3:05 with no hints" */
export function formatTimeAndHints({ hints, timeMs }: PuzzleResult): string {
  return `${formatClock(timeMs)} with ${formatHints(hints)}`;
}

/**
 * "18 moves in 1:42", "8 of 10 words in 3:05, 2 hints", "3:05 with no hints" or
 * "9 moves, par 7, in 3:05 with no hints"
 */
export function formatResult(result: GameResult): string {
  const time = formatClock(result.timeMs);
  if ("solved" in result) {
    return `${formatWords(result.solved)} in ${time}, ${formatHints(result.hints)}`;
  }
  if (!("moves" in result)) {
    return formatTimeAndHints(result);
  }
  return "par" in result
    ? `${formatMoves(result.moves)}, ${together("par", result.par)}, in ${formatTimeAndHints(result)}`
    : `${formatMoves(result.moves)} in ${time}`;
}
