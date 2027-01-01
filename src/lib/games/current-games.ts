import { PIXEL_PICTURES } from "@/data/pixel-pictures";
import { WORDS } from "@/data/words";
import {
  LIGHTS_LAYOUTS,
  allOff,
  solveLights,
  type LightsGame,
} from "@/lib/games/lights";
import {
  MEMORY_FACE_IDS,
  MEMORY_LAYOUTS,
  closeMismatch,
  isWon,
  type MemoryCard,
  type MemoryGame,
} from "@/lib/games/memory";
import {
  PIXEL_LEVEL_INFO,
  createPixelGame,
  isSolved as isPictureSolved,
  type PixelGame,
  type SquareState,
} from "@/lib/games/pixel-picture";
import { dailyPuzzleFor } from "@/lib/daily";
import { GAMES } from "@/lib/games/catalog";
import { isCount, isRecord, isTime, levelsOf } from "@/lib/games/records";
import {
  EMPTY,
  SUDOKU_LEVEL_INFO,
  countSolutions,
  findConflicts,
  isSolved as isSudokuSolved,
  type SudokuGame,
} from "@/lib/games/sudoku";
import {
  TILE_SLIDE_LAYOUTS,
  isSolvable,
  isSolved as areTilesSolved,
  type TileSlideGame,
} from "@/lib/games/tile-slide";
import {
  HINTS_PER_WORD,
  WORDS_PER_ROUND,
  type WordScrambleGame,
} from "@/lib/games/word-scramble";
import type { DailyPuzzle } from "@/types/daily";
import type { GameKey, GameLevel } from "@/types/games";

/** What each game needs to go on after the page was closed. */
export interface GameStates {
  memory: MemoryGame;
  tileSlide: TileSlideGame;
  wordScramble: WordScrambleGame;
  miniSudoku: SudokuGame;
  goodnightWindows: LightsGame;
  pixelPicture: PixelGame;
}

export interface CurrentGame<Key extends GameKey> {
  state: GameStates[Key];
  elapsedMs: number;
  /** False for a puzzle that was restarted and has no move yet. */
  started: boolean;
}

/** The daily puzzle has a place of its own, next to one for each game. */
type Day = Pick<DailyPuzzle, "dayKey" | "level"> | null;

type Saved = Record<string, unknown>;

function levelIn<Key extends GameKey>(
  game: Key,
  value: unknown,
): GameLevel<Key> | null {
  return levelsOf(game).find((level) => level === value) ?? null;
}

/** A list of exactly this many items that all pass, or null. */
function listOf<Item>(
  value: unknown,
  length: number,
  isItem: (item: unknown) => item is Item,
): Item[] | null {
  return Array.isArray(value) && value.length === length && value.every(isItem)
    ? value
    : null;
}

/** Different places on a board of `count`, or null. */
function placesIn(value: unknown, count: number): number[] | null {
  return Array.isArray(value) &&
    value.every((item): item is number => isCount(item, 0, count - 1)) &&
    new Set(value).size === value.length
    ? value
    : null;
}

/** Every place exactly once, or null. */
function orderOf(value: unknown, count: number): number[] | null {
  const places = placesIn(value, count);
  return places?.length === count ? places : null;
}

const isBoolean = (value: unknown) => typeof value === "boolean";

function isMemoryCard(value: unknown): value is MemoryCard {
  return (
    isRecord(value) &&
    MEMORY_FACE_IDS.some((face) => face === value.face) &&
    isBoolean(value.matched)
  );
}

function loadMemory(saved: Saved): MemoryGame | null {
  const size = levelIn("memory", saved.size);
  if (size === null) {
    return null;
  }
  const { columns, rows } = MEMORY_LAYOUTS[size];
  const cards = listOf(saved.cards, columns * rows, isMemoryCard);
  const open = placesIn(saved.open, columns * rows);
  if (cards === null || open === null || !isCount(saved.moves, 0)) {
    return null;
  }
  const inPairs = cards.every(
    ({ face, matched }) =>
      cards.filter((card) => card.face === face && card.matched === matched)
        .length === 2,
  );
  const openFaces = new Set(open.map((index) => cards[index].face));
  const game: MemoryGame = {
    size,
    cards: cards.map(({ face, matched }) => ({ face, matched })),
    open,
    moves: saved.moves,
  };
  return inPairs &&
    open.length <= 2 &&
    openFaces.size === open.length &&
    open.every((index) => !cards[index].matched) &&
    !isWon(game)
    ? // Seen already, so opening the page again is not a second look.
      closeMismatch(game)
    : null;
}

function loadTileSlide(saved: Saved): TileSlideGame | null {
  const size = levelIn("tileSlide", saved.size);
  if (size === null) {
    return null;
  }
  const { columns } = TILE_SLIDE_LAYOUTS[size];
  const start = orderOf(saved.start, columns * columns);
  const tiles = orderOf(saved.tiles, columns * columns);
  return start !== null &&
    tiles !== null &&
    [start, tiles].every(
      (board) => isSolvable(board, columns) && !areTilesSolved(board),
    ) &&
    isCount(saved.moves, 0)
    ? { size, start, tiles, moves: saved.moves, lastMove: null }
    : null;
}

function loadWordScramble(saved: Saved): WordScrambleGame | null {
  const level = levelIn("wordScramble", saved.level);
  const { index, solved, hints, puzzle } = saved;
  if (level === null || !isRecord(puzzle)) {
    return null;
  }
  const words = listOf(
    saved.words,
    WORDS_PER_ROUND,
    (word): word is string =>
      typeof word === "string" && WORDS[level].includes(word),
  );
  if (
    words === null ||
    new Set(words).size !== words.length ||
    !Array.isArray(saved.orders) ||
    !isCount(index, 0, words.length - 1) ||
    !isCount(solved, 0, index) ||
    !isCount(hints, 0, (index + 1) * HINTS_PER_WORD) ||
    !isCount(puzzle.hintsLeft, 0, HINTS_PER_WORD)
  ) {
    return null;
  }
  const savedOrders: unknown[] = saved.orders;
  const orders = words.flatMap((word, place) => {
    const order = orderOf(savedOrders[place], word.length);
    return order === null ? [] : [order];
  });
  const word = words[index];
  const order = orderOf(puzzle.order, word.length);
  const placed = placesIn(puzzle.placed, word.length);
  return orders.length === words.length && order !== null && placed !== null
    ? {
        level,
        words,
        orders,
        index,
        puzzle: { word, order, placed, hintsLeft: puzzle.hintsLeft },
        solved,
        hints,
        done: false,
      }
    : null;
}

function loadSudoku(saved: Saved): SudokuGame | null {
  const level = levelIn("miniSudoku", saved.level);
  if (level === null) {
    return null;
  }
  const { layout } = SUDOKU_LEVEL_INFO[level];
  const count = layout.size ** 2;
  const isNumber = (value: unknown): value is number =>
    isCount(value, EMPTY, layout.size);
  const start = listOf(saved.start, count, isNumber);
  const solution = listOf(saved.solution, count, isNumber);
  const cells = listOf(saved.cells, count, isNumber);
  const hinted = placesIn(saved.hinted, count);
  if (
    start === null ||
    solution === null ||
    cells === null ||
    hinted === null ||
    solution.includes(EMPTY) ||
    findConflicts(solution, layout).size > 0 ||
    // The starting numbers never change, and lead to this solution only.
    start.some(
      (number, index) =>
        number !== EMPTY &&
        (number !== solution[index] || number !== cells[index]),
    ) ||
    countSolutions(start, layout) !== 1 ||
    hinted.some(
      (index) => start[index] !== EMPTY || cells[index] !== solution[index],
    )
  ) {
    return null;
  }
  const game: SudokuGame = { level, start, solution, cells, hinted };
  return isSudokuSolved(game) ? null : game;
}

function loadLights(saved: Saved): LightsGame | null {
  const size = levelIn("goodnightWindows", saved.size);
  if (size === null) {
    return null;
  }
  const { columns } = LIGHTS_LAYOUTS[size];
  const count = columns * columns;
  const start = listOf(saved.start, count, isBoolean);
  const lights = listOf(saved.lights, count, isBoolean);
  if (
    start === null ||
    lights === null ||
    allOff(start) ||
    allOff(lights) ||
    solveLights(lights, columns) === null ||
    !isCount(saved.moves, 0) ||
    !isCount(saved.hints, 0)
  ) {
    return null;
  }
  const par = solveLights(start, columns)?.length;
  return par === undefined
    ? null
    : {
        size,
        start,
        lights,
        par,
        moves: saved.moves,
        hints: saved.hints,
        hinted: isCount(saved.hinted, 0, count - 1) ? saved.hinted : null,
      };
}

const isSquareState = (value: unknown): value is SquareState =>
  value === "blank" || value === "filled" || value === "marked";

function loadPixelPicture(saved: Saved): PixelGame | null {
  const level = levelIn("pixelPicture", saved.level);
  const picture =
    level && PIXEL_PICTURES[level].find(({ id }) => id === saved.picture);
  if (level === null || !picture) {
    return null;
  }
  const count = PIXEL_LEVEL_INFO[level].size ** 2;
  const squares = listOf(saved.squares, count, isSquareState);
  const hinted = placesIn(saved.hinted, count);
  if (squares === null || hinted === null) {
    return null;
  }
  const game = { ...createPixelGame(level, picture), squares, hinted };
  const hintsAreRight = hinted.every(
    (index) => squares[index] === (game.solution[index] ? "filled" : "marked"),
  );
  return hintsAreRight && !isPictureSolved(game) ? game : null;
}

/**
 * How each game is kept. Loading builds the game again from what was found, and
 * gives null for anything that could not be a game in progress, such as an
 * unknown level, a board that cannot be solved or one that already is.
 */
const FORMATS: {
  [Key in GameKey]: {
    save: (state: GameStates[Key]) => unknown;
    load: (saved: Saved) => GameStates[Key] | null;
  };
} = {
  memory: { save: (state) => state, load: loadMemory },
  // The last slide is only there to be animated.
  tileSlide: {
    save: (state) => ({ ...state, lastMove: null }),
    load: loadTileSlide,
  },
  wordScramble: { save: (state) => state, load: loadWordScramble },
  miniSudoku: { save: (state) => state, load: loadSudoku },
  goodnightWindows: { save: (state) => state, load: loadLights },
  pixelPicture: {
    // The drawing itself is in the app, so its id is enough.
    save: ({ level, picture, squares, hinted }) => ({
      level,
      picture: picture.id,
      squares,
      hinted,
    }),
    load: loadPixelPicture,
  },
};

function stateLevel(state: GameStates[GameKey]) {
  return "size" in state ? state.size : state.level;
}

/** The game to go on with, from anything found in storage, or null. */
export function currentGameIn<Key extends GameKey>(
  saved: unknown,
  game: Key,
  day: Day,
): CurrentGame<Key> | null {
  const slot = isRecord(saved) ? saved[day ? "daily" : game] : null;
  if (!isRecord(slot) || !isRecord(slot.state)) {
    return null;
  }
  if (day && (slot.game !== game || slot.dayKey !== day.dayKey)) {
    return null;
  }
  const state = FORMATS[game].load(slot.state);
  if (state === null || (day && stateLevel(state) !== day.level)) {
    return null;
  }
  return {
    state,
    elapsedMs: isTime(slot.elapsedMs) ? slot.elapsedMs : 0,
    started: slot.started !== false,
  };
}

/** Everything found in storage, with this game's place filled or emptied. */
export function withCurrentGame<Key extends GameKey>(
  saved: unknown,
  game: Key,
  day: Day,
  current: CurrentGame<Key> | null,
): Record<string, unknown> {
  const others = isRecord(saved) ? { ...saved } : {};
  delete others[day ? "daily" : game];
  if (current === null) {
    return others;
  }
  const slot = { ...current, state: FORMATS[game].save(current.state) };
  return day
    ? { ...others, daily: { ...slot, game, dayKey: day.dayKey } }
    : { ...others, [game]: slot };
}

export interface GameInProgress {
  game: GameKey;
  level: GameLevel<GameKey>;
  elapsedMs: number;
  /** It is today's puzzle. */
  daily: boolean;
  /** Null for games where nothing on the board says how far it is. */
  progress: { percent: number; text: string } | null;
}

/** "70%" of the pairs or empty cells, or "Word 6 of 10". */
export function progressOf(
  state: GameStates[GameKey],
): GameInProgress["progress"] {
  const share = (done: number, total: number) =>
    Math.floor((100 * done) / total);
  if ("cards" in state) {
    const found = state.cards.filter(({ matched }) => matched).length;
    const percent = share(found, state.cards.length);
    return { percent, text: `${percent}%` };
  }
  if ("words" in state) {
    return {
      percent: share(state.index, state.words.length),
      text: `Word ${state.index + 1} of ${state.words.length}`,
    };
  }
  if ("start" in state && "solution" in state) {
    // Says only how full it is, not whether the numbers are right.
    const empty = state.start.filter((number) => number === EMPTY).length;
    const left = state.cells.filter((number) => number === EMPTY).length;
    const percent = share(empty - left, empty);
    return { percent, text: `${percent}%` };
  }
  return null;
}

/** Every game with a move in it: today's puzzle first, then as listed. */
export function gamesInProgress(
  saved: unknown,
  todayKey: string,
): GameInProgress[] {
  const puzzle = dailyPuzzleFor(todayKey);
  const slots: [GameKey, Day][] = [
    [puzzle.game, puzzle],
    ...GAMES.map(({ key }): [GameKey, Day] => [key, null]),
  ];
  return slots.flatMap(([game, day]) => {
    const current = currentGameIn(saved, game, day);
    return current?.started
      ? [
          {
            game,
            level: stateLevel(current.state),
            elapsedMs: current.elapsedMs,
            daily: day !== null,
            progress: progressOf(current.state),
          },
        ]
      : [];
  });
}

/** Only the games in progress that can be gone on with, for a backup. */
export function sanitizeCurrentGames(saved: unknown): Record<string, unknown> {
  let games: Record<string, unknown> = {};
  function copy<Key extends GameKey>(game: Key, day: Day) {
    const current = currentGameIn(saved, game, day);
    if (current !== null) {
      games = withCurrentGame(games, game, day, current);
    }
  }
  for (const game of Object.keys(FORMATS) as GameKey[]) {
    copy(game, null);
  }
  const daily = isRecord(saved) ? saved.daily : null;
  if (isRecord(daily) && typeof daily.dayKey === "string") {
    const puzzle = dailyPuzzleFor(daily.dayKey);
    copy(puzzle.game, puzzle);
  }
  return games;
}
