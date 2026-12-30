import { formatClock } from "@/lib/games/stopwatch";
import { WORDS_PER_ROUND } from "@/lib/games/word-scramble";
import {
  GAME_LEVELS,
  type GameKey,
  type GameLevel,
  type GameRecords,
  type GameResult,
  type GameResults,
  type MovesResult,
  type PuzzleResult,
  type WordsResult,
} from "@/types/games";

export const EMPTY_GAME_RECORDS: GameRecords = {
  memory: {},
  tileSlide: {},
  wordScramble: {},
  miniSudoku: {},
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown, min: number, max = Infinity): value is number {
  return (
    Number.isInteger(value) && Number(value) >= min && Number(value) <= max
  );
}

function isTime(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function sanitizeMoves(value: Record<string, unknown>): MovesResult | null {
  const { moves, timeMs } = value;
  return isCount(moves, 1) && isTime(timeMs) ? { moves, timeMs } : null;
}

function sanitizeWords(value: Record<string, unknown>): WordsResult | null {
  const { solved, hints, timeMs } = value;
  return isCount(solved, 1, WORDS_PER_ROUND) &&
    isCount(hints, 0) &&
    isTime(timeMs)
    ? { solved, hints, timeMs }
    : null;
}

function sanitizePuzzle(value: Record<string, unknown>): PuzzleResult | null {
  const { hints, timeMs } = value;
  return isCount(hints, 0) && isTime(timeMs) ? { hints, timeMs } : null;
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
      sanitizeWords,
    ),
    miniSudoku: sanitizeLevels(
      saved.miniSudoku,
      GAME_LEVELS.miniSudoku,
      sanitizePuzzle,
    ),
  };
}

/** What decides a result, most important first; lower is better. */
function ranking(result: GameResult): number[] {
  if ("solved" in result) {
    return [-result.solved, result.hints, result.timeMs];
  }
  return "moves" in result
    ? [result.moves, result.timeMs]
    : [result.hints, result.timeMs];
}

/**
 * Fewer moves win, or more words and then fewer hints, or just fewer hints for
 * a puzzle. Time decides a draw. A round without a single word solved is never
 * a best.
 */
export function isBetterResult(
  result: GameResult,
  best: GameResult | undefined,
): boolean {
  if ("solved" in result && result.solved === 0) {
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

function formatHints(hints: number): string {
  return hints === 0
    ? "no hints"
    : `${hints} ${hints === 1 ? "hint" : "hints"}`;
}

/**
 * "18 moves in 1:42", "8 of 10 words in 3:05, 2 hints" or "3:05 with no hints"
 */
export function formatResult(result: GameResult): string {
  const time = formatClock(result.timeMs);
  if ("solved" in result) {
    return `${result.solved} of ${WORDS_PER_ROUND} words in ${time}, ${formatHints(result.hints)}`;
  }
  if (!("moves" in result)) {
    return `${time} with ${formatHints(result.hints)}`;
  }
  return `${result.moves} ${result.moves === 1 ? "move" : "moves"} in ${time}`;
}
