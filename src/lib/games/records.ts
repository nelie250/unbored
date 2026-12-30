import { formatClock } from "@/lib/games/stopwatch";
import {
  MEMORY_SIZES,
  type GameRecords,
  type GameResult,
  type MemorySize,
} from "@/types/games";

export const EMPTY_GAME_RECORDS: GameRecords = { memory: {} };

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

/**
 * Turns anything found in storage into valid records. Missing games and sizes
 * fall back to "no best yet", so data saved by an older version keeps working.
 */
export function sanitizeGameRecords(value: unknown): GameRecords {
  const memory: GameRecords["memory"] = {};
  if (isRecord(value) && isRecord(value.memory)) {
    for (const size of MEMORY_SIZES) {
      const result = sanitizeResult(value.memory[size]);
      if (result) {
        memory[size] = result;
      }
    }
  }
  return { memory };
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
export function withMemoryResult(
  records: GameRecords,
  size: MemorySize,
  result: GameResult,
): GameRecords {
  return isBetterResult(result, records.memory[size])
    ? { ...records, memory: { ...records.memory, [size]: result } }
    : records;
}

/** "18 moves in 1:42" */
export function formatResult({ moves, timeMs }: GameResult): string {
  return `${moves} ${moves === 1 ? "move" : "moves"} in ${formatClock(timeMs)}`;
}
