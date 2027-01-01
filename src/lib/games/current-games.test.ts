import { describe, expect, it } from "vitest";

import { PIXEL_PICTURES } from "@/data/pixel-pictures";
import { dailyPuzzleFor } from "@/lib/daily";
import {
  currentGameIn,
  gamesInProgress,
  progressOf,
  withCurrentGame,
  type GameStates,
} from "@/lib/games/current-games";
import {
  createLightsGame,
  giveHint as hintLights,
  pressLight,
} from "@/lib/games/lights";
import { createMemoryGame, flipCard } from "@/lib/games/memory";
import {
  createPixelGame,
  giveHint as hintPixel,
  paintSquares,
} from "@/lib/games/pixel-picture";
import { seededRandom } from "@/lib/games/random";
import { levelsOf } from "@/lib/games/records";
import {
  createSudokuGame,
  giveHint as hintSudoku,
  setNumber,
} from "@/lib/games/sudoku";
import {
  createTileSlideGame,
  legalMoves,
  moveInDirection,
  solvedTiles,
} from "@/lib/games/tile-slide";
import {
  createWordScrambleGame,
  placeLetter,
  revealLetter,
  skipWord,
} from "@/lib/games/word-scramble";
import { GAME_LEVELS, type GameKey, type GameLevel } from "@/types/games";

const KEYS = Object.keys(GAME_LEVELS) as GameKey[];
const random = () => seededRandom("saved");

/** Each game a few moves in, with hints where it has them. */
const PLAY: {
  [Key in GameKey]: (level: GameLevel<Key>) => GameStates[Key];
} = {
  memory: (size) => {
    const game = createMemoryGame(size, random());
    const pair = game.cards.findIndex(
      ({ face }, index) => index > 0 && face === game.cards[0].face,
    );
    const other = game.cards.findIndex(
      (_, index) => index > 0 && index !== pair,
    );
    return [0, pair, other].reduce(flipCard, game);
  },
  tileSlide: (size) => {
    const game = createTileSlideGame(size, random());
    const columns = Math.sqrt(game.tiles.length);
    return {
      ...moveInDirection(game, legalMoves(game.tiles, columns)[0]),
      lastMove: null,
    };
  },
  wordScramble: (level) =>
    placeLetter(
      revealLetter(skipWord(createWordScrambleGame(level, random()))),
      2,
    ),
  miniSudoku: (level) => {
    const game = hintSudoku(createSudokuGame(level, random()), 0);
    const empty = game.cells.indexOf(0);
    return setNumber(game, empty, (game.solution[empty] % 4) + 1);
  },
  goodnightWindows: (size) =>
    hintLights(pressLight(createLightsGame(size, random()), 4)),
  pixelPicture: (level) =>
    paintSquares(
      hintPixel(createPixelGame(level, PIXEL_PICTURES[level][1]), 0),
      [0, 1],
      "blank",
      "marked",
    ),
};

const firstLevel = <Key extends GameKey>(game: Key) =>
  PLAY[game](levelsOf(game)[0]);

/** What storage gives back. */
const stored = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

function save<Key extends GameKey>(game: Key, state: GameStates[Key]) {
  return stored(
    withCurrentGame({}, game, null, {
      state,
      elapsedMs: 65_000,
      started: true,
    }),
  ) as Record<string, { state: Record<string, unknown> }>;
}

function expectSame<Key extends GameKey>(game: Key, level: GameLevel<Key>) {
  const state = PLAY[game](level);
  expect(currentGameIn(save(game, state), game, null)).toEqual({
    state,
    elapsedMs: 65_000,
    started: true,
  });
}

describe("games in progress", () => {
  it.each(KEYS.flatMap((game) => levelsOf(game).map((level) => [game, level])))(
    "gives back %s at level %s as it was",
    (game, level) => {
      expectSame(game as GameKey, level as GameLevel<GameKey>);
    },
  );

  it("turns back two cards that did not match", () => {
    const game = PLAY.memory("easy");
    const [open] = game.open;
    const other = game.cards.findIndex(
      ({ face, matched }) => !matched && face !== game.cards[open].face,
    );
    const missed = flipCard(game, other);
    expect(missed.open).toEqual([open, other]);
    expect(
      currentGameIn(save("memory", missed), "memory", null)?.state,
    ).toEqual({ ...missed, open: [] });
  });

  it("keeps one of each game, and forgets only the one asked for", () => {
    const lights = PLAY.goodnightWindows("easy");
    const memory = PLAY.memory("easy");
    const both = withCurrentGame(
      save("memory", memory),
      "goodnightWindows",
      null,
      { state: lights, elapsedMs: 1, started: true },
    );
    expect(Object.keys(both)).toEqual(["memory", "goodnightWindows"]);
    const left = withCurrentGame(both, "memory", null, null);
    expect(currentGameIn(left, "memory", null)).toBeNull();
    expect(currentGameIn(left, "goodnightWindows", null)?.state).toEqual(
      lights,
    );
  });

  it("keeps the daily puzzle apart, for its own day, game and level", () => {
    const day = { dayKey: "2026-12-31", level: "medium" } as const;
    const state = PLAY.goodnightWindows("medium");
    const saved = stored(
      withCurrentGame({}, "goodnightWindows", day, {
        state,
        elapsedMs: 5,
        started: true,
      }),
    );
    expect(currentGameIn(saved, "goodnightWindows", day)?.state).toEqual(state);
    expect(currentGameIn(saved, "goodnightWindows", null)).toBeNull();
    expect(currentGameIn(saved, "memory", day)).toBeNull();
    for (const other of [
      { ...day, dayKey: "2027-01-07" },
      { ...day, level: "easy" } as const,
    ]) {
      expect(currentGameIn(saved, "goodnightWindows", other)).toBeNull();
    }
  });

  it("fills in what older data does not have", () => {
    const saved = save("memory", PLAY.memory("easy"));
    const { state } = saved.memory;
    for (const elapsedMs of [undefined, null, -1, "12"]) {
      expect(
        currentGameIn({ memory: { state, elapsedMs } }, "memory", null),
      ).toMatchObject({ elapsedMs: 0, started: true });
    }
  });

  it.each(KEYS)("ignores anything that is not a game of %s", (game) => {
    for (const value of [
      null,
      7,
      "x",
      [],
      {},
      { [game]: null },
      { [game]: {} },
      { [game]: { state: null } },
      { [game]: { state: [] } },
      { [game]: { state: {} } },
    ]) {
      expect(currentGameIn(value, game, null)).toBeNull();
    }
    // Every part that matters, missing or of another kind.
    const good = save(game, firstLevel(game) as never)[game].state;
    for (const field of Object.keys(good)) {
      if (["lastMove", "par", "hinted", "done"].includes(field)) {
        continue;
      }
      // No card face up is fine.
      const empty = field === "open" ? [] : [[]];
      for (const bad of [undefined, null, "x", -1, 1.5, ...empty, [99], {}]) {
        expect(
          currentGameIn(
            { [game]: { state: { ...good, [field]: bad } } },
            game,
            null,
          ),
          `${field}: ${JSON.stringify(bad)}`,
        ).toBeNull();
      }
    }
  });

  it("ignores boards that cannot be, and games that are over", () => {
    const memory = PLAY.memory("easy");
    const slide = PLAY.tileSlide("easy");
    const words = PLAY.wordScramble("easy");
    const sudoku = PLAY.miniSudoku("4-easy");
    const lights = PLAY.goodnightWindows("medium");
    const pixel = save("pixelPicture", PLAY.pixelPicture("easy")).pixelPicture
      .state;
    const [face] = memory.cards;
    const given = sudoku.start.findIndex((number) => number !== 0);
    const swapped = [...solvedTiles(3)];
    [swapped[0], swapped[1]] = [swapped[1], swapped[0]];
    const cases: [GameKey, object][] = [
      ["memory", { ...memory, cards: memory.cards.map(() => face) }],
      [
        "memory",
        {
          ...memory,
          cards: memory.cards.map((card) => ({ ...card, matched: true })),
          open: [],
        },
      ],
      ["memory", { ...memory, open: [0] }],
      ["tileSlide", { ...slide, tiles: swapped }],
      ["tileSlide", { ...slide, tiles: solvedTiles(3) }],
      ["wordScramble", { ...words, words: words.words.map(() => "zzzz") }],
      ["wordScramble", { ...words, index: 10 }],
      ["wordScramble", { ...words, solved: 9 }],
      ["miniSudoku", { ...sudoku, cells: sudoku.solution }],
      [
        "miniSudoku",
        {
          ...sudoku,
          cells: sudoku.cells.map((n, index) => (index === given ? 0 : n)),
        },
      ],
      ["miniSudoku", { ...sudoku, start: sudoku.start.map(() => 0) }],
      ["miniSudoku", { ...sudoku, hinted: [given] }],
      [
        "goodnightWindows",
        { ...lights, lights: lights.lights.map(() => false) },
      ],
      [
        "goodnightWindows",
        // One window alone can never be switched off on this board.
        { ...lights, lights: lights.lights.map((_, index) => index === 0) },
      ],
      ["pixelPicture", { ...pixel, picture: "no-such-picture" }],
      ["pixelPicture", { ...pixel, hinted: [3] }],
      [
        "pixelPicture",
        {
          ...pixel,
          hinted: [],
          squares: PLAY.pixelPicture("easy").solution.map((filled) =>
            filled ? "filled" : "blank",
          ),
        },
      ],
    ];
    for (const [index, [game, state]] of cases.entries()) {
      expect(
        currentGameIn({ [game]: { state } }, game, null),
        `case ${index}, ${game}`,
      ).toBeNull();
    }
  });
});

describe("gamesInProgress", () => {
  const today = "2026-12-31";
  const puzzle = dailyPuzzleFor(today);
  const lights = {
    state: PLAY.goodnightWindows("medium"),
    elapsedMs: 9000,
    started: true,
  };

  it("lists today's puzzle first, then the games that have a move", () => {
    let saved = withCurrentGame({}, "tileSlide", null, {
      state: PLAY.tileSlide("easy"),
      elapsedMs: 5000,
      started: true,
    });
    saved = withCurrentGame(saved, "memory", null, {
      state: PLAY.memory("easy"),
      elapsedMs: 0,
      started: false,
    });
    saved = withCurrentGame(saved, "goodnightWindows", puzzle, lights);

    expect(gamesInProgress(stored(saved), today)).toEqual([
      {
        game: "goodnightWindows",
        level: "medium",
        elapsedMs: 9000,
        daily: true,
        progress: null,
      },
      {
        game: "tileSlide",
        level: "easy",
        elapsedMs: 5000,
        daily: false,
        progress: null,
      },
    ]);
  });

  it("leaves out another day's puzzle and anything unreadable", () => {
    const saved = withCurrentGame({}, "goodnightWindows", puzzle, lights);
    expect(gamesInProgress(stored(saved), "2027-01-07")).toEqual([]);
    expect(gamesInProgress(null, today)).toEqual([]);
    expect(gamesInProgress({ memory: { state: "?" } }, today)).toEqual([]);
  });
});

describe("progressOf", () => {
  const random = () => 0;

  it("is the share of found pairs, words behind you or filled cells", () => {
    const memory = createMemoryGame("easy", random);
    const cards = memory.cards.map((card, index) => ({
      ...card,
      matched: index < 6,
    }));
    expect(progressOf({ ...memory, cards })).toEqual({
      percent: 50,
      text: "50%",
    });
    const words = createWordScrambleGame("easy", random);
    expect(progressOf({ ...words, index: 5 })).toEqual({
      percent: 50,
      text: "Word 6 of 10",
    });
    const sudoku = createSudokuGame("4-easy", random);
    expect(progressOf(sudoku)?.percent).toBe(0);
    expect(progressOf({ ...sudoku, cells: sudoku.solution })?.percent).toBe(
      100,
    );
  });

  it("is nothing where the board does not say how far it is", () => {
    expect(progressOf(createLightsGame("easy", random))).toBeNull();
  });
});
