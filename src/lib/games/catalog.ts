import type { Category } from "@/types/activity";
import type { GameDifficulty, GameId, GameKey } from "@/types/games";

export interface GameInfo {
  /** Kebab-case; a playable game lives at `/play/<id>`. */
  id: GameId;
  /** What its saved results are filed under. */
  key: GameKey;
  name: string;
  /** One short line. */
  description: string;
  /** Rough time, e.g. "2-5 min". */
  time: string;
  /** Easiest and hardest level; the same one twice means a single level. */
  difficulty: readonly [GameDifficulty, GameDifficulty];
  /** Card colour and drawing, borrowed from the activity categories. */
  tone: Category;
  playable: boolean;
}

export const GAMES: readonly GameInfo[] = [
  {
    id: "memory-match",
    key: "memory",
    name: "Memory Match",
    description: "Turn over two cards at a time and find every pair.",
    time: "1-5 min",
    difficulty: ["Easy", "Hard"],
    tone: "relax",
    playable: true,
  },
  {
    id: "word-scramble",
    key: "wordScramble",
    name: "Word Scramble",
    description: "Put the mixed-up letters back in order.",
    time: "2-5 min",
    difficulty: ["Easy", "Hard"],
    tone: "learn",
    playable: true,
  },
  {
    id: "tile-slide",
    key: "tileSlide",
    name: "Tile Slide",
    description: "Slide the tiles around until the numbers line up.",
    time: "3-10 min",
    difficulty: ["Easy", "Normal"],
    tone: "explore",
    playable: true,
  },
  {
    id: "mini-sudoku",
    key: "miniSudoku",
    name: "Mini Sudoku",
    description: "Fill a small grid so that no number repeats.",
    time: "2-10 min",
    difficulty: ["Easy", "Hard"],
    tone: "create",
    playable: true,
  },
  {
    id: "goodnight-windows",
    key: "goodnightWindows",
    name: "Goodnight Windows",
    description: "Switch off every window. Each press changes its neighbours.",
    time: "1-10 min",
    difficulty: ["Easy", "Hard"],
    tone: "help",
    playable: true,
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

/** "Easy to Hard", or just "Easy" when there is one level. */
export function formatDifficulty([from, to]: GameInfo["difficulty"]): string {
  return from === to ? from : `${from} to ${to}`;
}
