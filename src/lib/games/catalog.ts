import type { Category } from "@/types/activity";
import type { GameDifficulty, GameId, GameKey } from "@/types/games";

export type GameKind = "relaxing" | "brain-teaser" | "words";

export interface GameInfo {
  /** Kebab-case; a playable game lives at `/play/<id>`. */
  id: GameId;
  /** What its saved results are filed under. */
  key: GameKey;
  name: string;
  /** Fits on one line of a phone: at most 28 characters. */
  description: string;
  /** Usual time in minutes: a short game and a long one. */
  minutes: readonly [number, number];
  /** What the filters on the hub find it by. */
  kinds: readonly GameKind[];
  /** Easiest and hardest level; the same one twice means a single level. */
  difficulty: readonly [GameDifficulty, GameDifficulty];
  /** Card colour, borrowed from the activity categories. */
  tone: Category;
  playable: boolean;
  /** The latest addition, which gets a badge on the hub. */
  isNew?: true;
}

export const GAMES: readonly GameInfo[] = [
  {
    id: "memory-match",
    key: "memory",
    name: "Memory Match",
    description: "Find every matching pair.",
    minutes: [1, 5],
    kinds: ["relaxing"],
    difficulty: ["Easy", "Hard"],
    tone: "relax",
    playable: true,
  },
  {
    id: "word-scramble",
    key: "wordScramble",
    name: "Word Scramble",
    description: "Unscramble every word.",
    minutes: [2, 5],
    kinds: ["words"],
    difficulty: ["Easy", "Hard"],
    tone: "learn",
    playable: true,
  },
  {
    id: "tile-slide",
    key: "tileSlide",
    name: "Tile Slide",
    description: "Slide the tiles into order.",
    minutes: [3, 10],
    kinds: ["brain-teaser"],
    difficulty: ["Easy", "Medium"],
    tone: "explore",
    playable: true,
  },
  {
    id: "mini-sudoku",
    key: "miniSudoku",
    name: "Mini Sudoku",
    description: "Fill the grid, no repeats.",
    minutes: [2, 10],
    kinds: ["brain-teaser"],
    difficulty: ["Easy", "Hard"],
    tone: "create",
    playable: true,
  },
  {
    id: "goodnight-windows",
    key: "goodnightWindows",
    name: "Goodnight Windows",
    description: "Switch off every window.",
    minutes: [1, 10],
    kinds: ["relaxing", "brain-teaser"],
    difficulty: ["Easy", "Hard"],
    tone: "help",
    playable: true,
  },
  {
    id: "pixel-picture",
    key: "pixelPicture",
    name: "Pixel Picture",
    description: "Reveal a hidden picture.",
    minutes: [1, 15],
    kinds: ["relaxing", "brain-teaser"],
    difficulty: ["Easy", "Hard"],
    tone: "connect",
    playable: true,
    isNew: true,
  },
];

/** The game with this page id, if there is one. */
export function gameById(id: string): GameInfo | undefined {
  return GAMES.find((game) => game.id === id);
}

export function gameByKey(key: GameKey): GameInfo {
  const game = GAMES.find((item) => item.key === key);
  if (!game) {
    throw new Error(`No game is listed for "${key}"`);
  }
  return game;
}

export function gameHref(game: Pick<GameInfo, "id">): string {
  return `/play/${game.id}`;
}

/** "2-5 min" */
export function formatMinutes([from, to]: GameInfo["minutes"]): string {
  return `${from}-${to} min`;
}

/** "Easy to Hard", or just "Easy" when there is one level. */
export function formatDifficulty([from, to]: GameInfo["difficulty"]): string {
  return from === to ? from : `${from} to ${to}`;
}
