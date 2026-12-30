import { formatClock } from "@/lib/games/stopwatch";
import {
  GAME_LEVELS,
  type GameKey,
  type GameLevel,
  type GameRecords,
  type GameResult,
} from "@/types/games";

export const EMPTY_GAME_RECORDS: GameRecords = {
  memory: {},
  tileSlide: {},
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sanitizeResult(value: unknown): GameResult | null {
  if (!isRecord(value)) {
    return null;
  }
  const { moves, timeMs } = value;
  if (typeof moves !== "number" || !Number.isInteger(moves) || moves < 1) {
    return null;
  }
  if (typeof timeMs !== "number" || !Number.isFinite(timeMs) || timeMs < 0) {
    return null;
  }
  return { moves, timeMs };
}

function sanitizeLevels<Level extends string>(
  value: unknown,
  levels: readonly Level[],
): Partial<Record<Level, GameResult>> {
  const bests: Partial<Record<Level, GameResult>> = {};
  if (isRecord(value)) {
    for (const level of levels) {
      const result = sanitizeResult(value[level]);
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
    memory: sanitizeLevels(saved.memory, GAME_LEVELS.memory),
    tileSlide: sanitizeLevels(saved.tileSlide, GAME_LEVELS.tileSlide),
  };
}

/** Fewer moves win; the same number of moves is decided by time. */
export function isBetterResult(
  result: GameResult,
  best: GameResult | undefined,
): boolean {
  if (best === undefined || result.moves !== best.moves) {
    return best === undefined || result.moves < best.moves;
  }
  return result.timeMs < best.timeMs;
}

/** Returns records with the result added if it is a new best. */
export function withResult<Key extends GameKey>(
  records: GameRecords,
  game: Key,
  level: GameLevel<Key>,
  result: GameResult,
): GameRecords {
  const bests: Partial<Record<GameLevel<Key>, GameResult>> = records[game];
  return isBetterResult(result, bests[level])
    ? { ...records, [game]: { ...bests, [level]: result } }
    : records;
}

/** "18 moves in 1:42" */
export function formatResult({ moves, timeMs }: GameResult): string {
  return `${moves} ${moves === 1 ? "move" : "moves"} in ${formatClock(timeMs)}`;
}
