import type { GameKey, GameLevel, GamePlay } from "@/types/games";

/** The puzzle of one day. */
export interface DailyPuzzle {
  /** Local calendar day, e.g. "2026-12-31". It is also the seed. */
  dayKey: string;
  game: GameKey;
  level: GameLevel<GameKey>;
}

/** Daily puzzles that were finished, as kept in localStorage. */
export interface DailyRecords {
  /**
   * How each day's puzzle went, by day key. Null when the result could not be
   * read; the day still counts.
   */
  completed: Readonly<Record<string, GamePlay | null>>;
}
