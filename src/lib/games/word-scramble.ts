import { WORDS } from "@/data/words";
import { hasRudeRun } from "@/lib/games/rude-letters";
import { shuffle, type RandomSource } from "@/lib/games/shuffle";
import { WORD_LEVELS, type WordLevel } from "@/types/games";

export const WORDS_PER_ROUND = 10;
/** A round with fewer solved words does not count as finished. */
export const MIN_SOLVED_WORDS = 3;
export const HINTS_PER_WORD = 2;

export const WORD_LEVEL_INFO: Record<
  WordLevel,
  { label: string; minLetters: number; maxLetters: number }
> = {
  easy: { label: "Easy", minLetters: 4, maxLetters: 5 },
  medium: { label: "Medium", minLetters: 6, maxLetters: 6 },
  hard: { label: "Hard", minLetters: 7, maxLetters: 8 },
};

/** One scrambled word. A letter's id is its place in `word`. */
export interface WordPuzzle {
  word: string;
  /** Letter ids in the order the tiles are shown. */
  order: readonly number[];
  /** Letter ids in the player's answer, first letter first. */
  placed: readonly number[];
  hintsLeft: number;
}

export interface WordScrambleGame {
  level: WordLevel;
  /** The words of this round. */
  words: readonly string[];
  /** How each word's letters are mixed up at first. */
  orders: readonly (readonly number[])[];
  /** Which word is being played, from 0. */
  index: number;
  puzzle: WordPuzzle;
  solved: number;
  /** Letters revealed in the whole round. */
  hints: number;
  done: boolean;
}

function lettersKey(word: string): string {
  return [...word].sort().join("");
}

/** Every listed word by its letters. Sorting them all for each word is slow. */
const WORDS_BY_LETTERS = new Map<string, string[]>();
for (const word of WORD_LEVELS.flatMap((level) => WORDS[level])) {
  const key = lettersKey(word);
  WORDS_BY_LETTERS.set(key, [...(WORDS_BY_LETTERS.get(key) ?? []), word]);
}

/** The word, then every other listed word made from exactly its letters. */
export function acceptedWords(word: string): string[] {
  const sameLetters = WORDS_BY_LETTERS.get(lettersKey(word)) ?? [];
  return [word, ...sameLetters.filter((other) => other !== word)];
}

function spell(word: string, ids: readonly number[]): string {
  return ids.map((id) => word[id]).join("");
}

/** What the player has built so far. */
export function answerText({ word, placed }: WordPuzzle): string {
  return spell(word, placed);
}

/** How many tries at a random order before swapping two letters instead. */
const SHUFFLE_TRIES = 20;

/**
 * Puts the tiles in a new order that never shows an accepted word or a rude
 * run of letters, and that looks different from before to the player, who sees
 * only the unplaced tiles.
 */
function mixTiles(puzzle: WordPuzzle, random: RandomSource): WordPuzzle {
  const { word, order, placed } = puzzle;
  const accepted = acceptedWords(word);
  const visible = (ids: readonly number[]) =>
    spell(
      word,
      ids.filter((id) => !placed.includes(id)),
    );
  const isFresh = (ids: readonly number[]) =>
    !accepted.includes(spell(word, ids)) &&
    !hasRudeRun(spell(word, ids)) &&
    visible(ids) !== visible(order);

  for (let tries = 0; tries < SHUFFLE_TRIES; tries += 1) {
    const mixed = shuffle(order, random);
    if (isFresh(mixed)) {
      return { ...puzzle, order: mixed };
    }
  }
  for (let first = 0; first < order.length; first += 1) {
    for (let second = first + 1; second < order.length; second += 1) {
      const swapped = [...order];
      [swapped[first], swapped[second]] = [swapped[second], swapped[first]];
      if (isFresh(swapped)) {
        return { ...puzzle, order: swapped };
      }
    }
  }
  return puzzle;
}

export function createPuzzle(word: string, random: RandomSource): WordPuzzle {
  const order = Array.from(word, (_, id) => id);
  return mixTiles(
    { word, order, placed: [], hintsLeft: HINTS_PER_WORD },
    random,
  );
}

/** Picks different words, and never two made from the same letters. */
export function pickWords(
  words: readonly string[],
  count: number,
  random: RandomSource,
): string[] {
  const seen = new Set<string>();
  return shuffle(words, random)
    .filter((word) => {
      const key = lettersKey(word);
      return !seen.has(key) && seen.add(key);
    })
    .slice(0, count);
}

export function createWordScrambleGame(
  level: WordLevel,
  random: RandomSource,
): WordScrambleGame {
  const words = pickWords(WORDS[level], WORDS_PER_ROUND, random);
  return startRound(
    level,
    words,
    // All at once, so that a round can start again with the same letters.
    words.map((word) => createPuzzle(word, random).order),
  );
}

function startRound(
  level: WordLevel,
  words: WordScrambleGame["words"],
  orders: WordScrambleGame["orders"],
): WordScrambleGame {
  return {
    level,
    words,
    orders,
    index: 0,
    puzzle: puzzleAt({ words, orders }, 0),
    solved: 0,
    hints: 0,
    done: false,
  };
}

/** One word of a round, as it is at first. */
function puzzleAt(
  { words, orders }: Pick<WordScrambleGame, "words" | "orders">,
  index: number,
): WordPuzzle {
  return {
    word: words[index],
    order: orders[index],
    placed: [],
    hintsLeft: HINTS_PER_WORD,
  };
}

/** The same words from the start. */
export function restartWordScramble(game: WordScrambleGame): WordScrambleGame {
  return startRound(game.level, game.words, game.orders);
}

function withPlaced(
  game: WordScrambleGame,
  placed: readonly number[],
): WordScrambleGame {
  return { ...game, puzzle: { ...game.puzzle, placed } };
}

/** Puts a letter at the end of the answer. */
export function placeLetter(
  game: WordScrambleGame,
  id: number,
): WordScrambleGame {
  const { order, placed } = game.puzzle;
  return game.done || placed.includes(id) || !order.includes(id)
    ? game
    : withPlaced(game, [...placed, id]);
}

/** Puts a typed letter in the answer, using the first free tile that has it. */
export function typeLetter(
  game: WordScrambleGame,
  letter: string,
): WordScrambleGame {
  const { word, order, placed } = game.puzzle;
  const id = order.find(
    (tile) => word[tile] === letter.toLowerCase() && !placed.includes(tile),
  );
  return id === undefined ? game : placeLetter(game, id);
}

/** Takes one letter back; the letters after it move up. */
export function takeBackLetter(
  game: WordScrambleGame,
  id: number,
): WordScrambleGame {
  const { placed } = game.puzzle;
  return game.done || !placed.includes(id)
    ? game
    : withPlaced(
        game,
        placed.filter((other) => other !== id),
      );
}

export function takeBackLast(game: WordScrambleGame): WordScrambleGame {
  const last = game.puzzle.placed.at(-1);
  return last === undefined ? game : takeBackLetter(game, last);
}

/** Goes to the next word, or ends the round after the last one. */
function advance(game: WordScrambleGame): WordScrambleGame {
  const index = game.index + 1;
  return index < game.words.length
    ? { ...game, index, puzzle: puzzleAt(game, index) }
    : { ...game, done: true };
}

export type CheckOutcome = "solved" | "wrong" | "incomplete";

/** Checks the answer. A right one counts and moves on to the next word. */
export function checkAnswer(game: WordScrambleGame): {
  game: WordScrambleGame;
  outcome: CheckOutcome;
} {
  const { word, placed } = game.puzzle;
  if (game.done || placed.length < word.length) {
    return { game, outcome: "incomplete" };
  }
  if (!acceptedWords(word).includes(answerText(game.puzzle))) {
    return { game, outcome: "wrong" };
  }
  return {
    game: advance({ ...game, solved: game.solved + 1 }),
    outcome: "solved",
  };
}

/** Gives up on this word; it does not count as solved. */
export function skipWord(game: WordScrambleGame): WordScrambleGame {
  return game.done ? game : advance(game);
}

function sharedStart(a: string, b: string): number {
  let length = 0;
  while (length < a.length && a[length] === b[length]) {
    length += 1;
  }
  return length;
}

/**
 * Keeps the letters that are right so far, adds the next right one and gives
 * the rest back. It follows whichever accepted word the player is closest to.
 * Nothing is spent when no hints are left or the answer is already right.
 */
export function revealLetter(game: WordScrambleGame): WordScrambleGame {
  const { word, order, placed, hintsLeft } = game.puzzle;
  if (game.done || hintsLeft === 0) {
    return game;
  }
  const answer = answerText(game.puzzle);
  const target = acceptedWords(word).reduce((best, other) =>
    sharedStart(answer, other) > sharedStart(answer, best) ? other : best,
  );
  const kept = placed.slice(0, sharedStart(answer, target));
  const next = order.find(
    (id) => word[id] === target[kept.length] && !kept.includes(id),
  );
  if (next === undefined) {
    return game;
  }
  return {
    ...game,
    hints: game.hints + 1,
    puzzle: {
      ...game.puzzle,
      placed: [...kept, next],
      hintsLeft: hintsLeft - 1,
    },
  };
}

/** Shows the letters in another order. The answer so far stays. */
export function shuffleAgain(
  game: WordScrambleGame,
  random: RandomSource,
): WordScrambleGame {
  const puzzle = game.done ? game.puzzle : mixTiles(game.puzzle, random);
  return puzzle === game.puzzle ? game : { ...game, puzzle };
}
