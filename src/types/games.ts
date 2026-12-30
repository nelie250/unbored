export const GAME_DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;

export type GameDifficulty = (typeof GAME_DIFFICULTIES)[number];

export const MEMORY_SIZES = ["easy", "medium", "hard"] as const;

export type MemorySize = (typeof MEMORY_SIZES)[number];

/** How a finished game went. */
export interface GameResult {
  moves: number;
  timeMs: number;
}

/** Best results for every game, as kept in localStorage. */
export interface GameRecords {
  memory: Partial<Record<MemorySize, GameResult>>;
}
