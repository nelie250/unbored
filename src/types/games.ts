export const GAME_DIFFICULTIES = ["Easy", "Normal", "Medium", "Hard"] as const;

export type GameDifficulty = (typeof GAME_DIFFICULTIES)[number];

export const MEMORY_SIZES = ["easy", "medium", "hard"] as const;

export type MemorySize = (typeof MEMORY_SIZES)[number];

export const TILE_SLIDE_SIZES = ["easy", "normal"] as const;

export type TileSlideSize = (typeof TILE_SLIDE_SIZES)[number];

export const WORD_LEVELS = ["easy", "medium", "hard"] as const;

export type WordLevel = (typeof WORD_LEVELS)[number];

export const SUDOKU_LEVELS = [
  "4-easy",
  "4-harder",
  "6-easy",
  "6-harder",
] as const;

export type SudokuLevel = (typeof SUDOKU_LEVELS)[number];

export const LIGHTS_SIZES = ["easy", "medium", "hard"] as const;

export type LightsSize = (typeof LIGHTS_SIZES)[number];

export const PIXEL_LEVELS = ["easy", "medium", "hard"] as const;

export type PixelLevel = (typeof PIXEL_LEVELS)[number];

/** One hidden picture of Pixel Picture. */
export interface PixelPicture {
  /** Kebab-case and unique; kept in storage once the picture has been seen. */
  id: string;
  /** Shown when the picture is finished. */
  title: string;
  /** From top to bottom; "#" is a filled square and "." an empty one. */
  rows: readonly string[];
}

/** Every game that keeps best results, with its levels. */
export const GAME_LEVELS = {
  memory: MEMORY_SIZES,
  tileSlide: TILE_SLIDE_SIZES,
  wordScramble: WORD_LEVELS,
  miniSudoku: SUDOKU_LEVELS,
  goodnightWindows: LIGHTS_SIZES,
  pixelPicture: PIXEL_LEVELS,
} as const;

export type GameKey = keyof typeof GAME_LEVELS;

/** Each game's page, at `/play/<id>`. */
export const GAME_IDS = [
  "memory-match",
  "word-scramble",
  "tile-slide",
  "mini-sudoku",
  "goodnight-windows",
  "pixel-picture",
] as const;

export type GameId = (typeof GAME_IDS)[number];

export type GameLevel<Key extends GameKey> = (typeof GAME_LEVELS)[Key][number];

/** How a game that is solved in moves went. */
export interface MovesResult {
  moves: number;
  timeMs: number;
}

/** How a round of words went. */
export interface WordsResult {
  solved: number;
  /** Letters revealed. */
  hints: number;
  timeMs: number;
}

/** How a puzzle that is either solved or not went. */
export interface PuzzleResult {
  /** Cells or squares filled in by a hint. */
  hints: number;
  timeMs: number;
}

/** How a puzzle with a known fewest number of moves went. */
export interface ParResult {
  moves: number;
  /** The fewest moves possible. */
  par: number;
  hints: number;
  timeMs: number;
}

/** What each game keeps as a result. */
export interface GameResults {
  memory: MovesResult;
  tileSlide: MovesResult;
  wordScramble: WordsResult;
  miniSudoku: PuzzleResult;
  goodnightWindows: ParResult;
  pixelPicture: PuzzleResult;
}

/** How a finished game went. */
export type GameResult = GameResults[GameKey];

/** One finished game, as kept in history. */
export interface GamePlay {
  game: GameKey;
  level: GameLevel<GameKey>;
  result: GameResult;
}

/** Best results for every game, as kept in localStorage. */
export type GameRecords = {
  [Key in GameKey]: Partial<Record<GameLevel<Key>, GameResults[Key]>>;
};
