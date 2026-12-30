export const GAME_DIFFICULTIES = ["Easy", "Normal", "Medium", "Hard"] as const;

export type GameDifficulty = (typeof GAME_DIFFICULTIES)[number];

export const MEMORY_SIZES = ["easy", "medium", "hard"] as const;

export type MemorySize = (typeof MEMORY_SIZES)[number];

export const TILE_SLIDE_SIZES = ["easy", "normal"] as const;

export type TileSlideSize = (typeof TILE_SLIDE_SIZES)[number];

/** Every game that keeps best results, with its levels. */
export const GAME_LEVELS = {
  memory: MEMORY_SIZES,
  tileSlide: TILE_SLIDE_SIZES,
} as const;

export type GameKey = keyof typeof GAME_LEVELS;

export type GameLevel<Key extends GameKey> = (typeof GAME_LEVELS)[Key][number];

/** How a finished game went. */
export interface GameResult {
  moves: number;
  timeMs: number;
}

/** Best results for every game, as kept in localStorage. */
export type GameRecords = {
  [Key in GameKey]: Partial<Record<GameLevel<Key>, GameResult>>;
};
