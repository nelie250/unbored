import { shuffle, type RandomSource } from "@/lib/games/shuffle";
import type { MemorySize } from "@/types/games";

/** Every picture a card can show, with the words screen readers hear. */
export const MEMORY_FACES = {
  pencil: "pencil",
  book: "open book",
  ball: "basketball",
  chat: "speech bubbles",
  plane: "paper plane",
  cup: "coffee cup",
  heart: "heart",
  flower: "flower",
  flame: "flame",
  clock: "clock",
  bookmark: "bookmark",
  sparkles: "sparkles",
} as const;

export type MemoryFaceId = keyof typeof MEMORY_FACES;

export const MEMORY_FACE_IDS = Object.keys(MEMORY_FACES) as MemoryFaceId[];

export interface MemoryLayout {
  label: string;
  columns: number;
  rows: number;
}

export const MEMORY_LAYOUTS: Record<MemorySize, MemoryLayout> = {
  easy: { label: "Easy", columns: 4, rows: 3 },
  medium: { label: "Medium", columns: 4, rows: 4 },
  hard: { label: "Hard", columns: 6, rows: 4 },
};

export interface MemoryCard {
  face: MemoryFaceId;
  matched: boolean;
}

export interface MemoryGame {
  size: MemorySize;
  cards: readonly MemoryCard[];
  /** Indexes of unmatched cards that are face up: never more than two. */
  open: readonly number[];
  /** One move is turning over two cards. */
  moves: number;
}

export function pairCount(size: MemorySize): number {
  const { columns, rows } = MEMORY_LAYOUTS[size];
  return (columns * rows) / 2;
}

/** Deals a shuffled deck in which every face appears exactly twice. */
export function createMemoryGame(
  size: MemorySize,
  random: RandomSource,
): MemoryGame {
  const faces = shuffle(MEMORY_FACE_IDS, random).slice(0, pairCount(size));
  const deck = shuffle(
    faces.flatMap((face) => [face, face]),
    random,
  );
  return {
    size,
    cards: deck.map((face) => ({ face, matched: false })),
    open: [],
    moves: 0,
  };
}

/** The same deck from the start. */
export function restartMemory(game: MemoryGame): MemoryGame {
  return {
    ...game,
    cards: game.cards.map(({ face }) => ({ face, matched: false })),
    open: [],
    moves: 0,
  };
}

/** True while two cards that do not match are face up. */
export function hasMismatch(game: MemoryGame): boolean {
  return game.open.length === 2;
}

/** Turns two cards that did not match face down again. */
export function closeMismatch(game: MemoryGame): MemoryGame {
  return hasMismatch(game) ? { ...game, open: [] } : game;
}

/**
 * Turns a card face up.
 *
 * - Matched cards and cards that are already face up do nothing.
 * - The second card is one move: a match stays up, a mismatch waits for
 *   `closeMismatch`.
 * - Turning a third card closes the mismatch first, so at most two are open.
 */
export function flipCard(game: MemoryGame, index: number): MemoryGame {
  const card = game.cards[index];
  if (card === undefined || card.matched || game.open.includes(index)) {
    return game;
  }

  const [first] = closeMismatch(game).open;
  if (first === undefined) {
    return { ...game, open: [index] };
  }

  const moves = game.moves + 1;
  if (game.cards[first].face !== card.face) {
    return { ...game, open: [first, index], moves };
  }
  return {
    ...game,
    cards: game.cards.map((item, position) =>
      position === first || position === index
        ? { ...item, matched: true }
        : item,
    ),
    open: [],
    moves,
  };
}

export function pairsFound(game: MemoryGame): number {
  return game.cards.filter((card) => card.matched).length / 2;
}

export function isWon(game: MemoryGame): boolean {
  return game.cards.every((card) => card.matched);
}

/** Accessible name, e.g. "Card 5, face down" or "Card 5, heart, matched". */
export function cardLabel(game: MemoryGame, index: number): string {
  const card = game.cards[index];
  const position = `Card ${index + 1}`;
  if (card.matched) {
    return `${position}, ${MEMORY_FACES[card.face]}, matched`;
  }
  return game.open.includes(index)
    ? `${position}, ${MEMORY_FACES[card.face]}`
    : `${position}, face down`;
}

/** What to announce after turning over the card at `index`. */
export function describeFlip(game: MemoryGame, index: number): string {
  const name = MEMORY_FACES[game.cards[index].face];
  if (isWon(game)) {
    return `Match: ${name}. You found every pair!`;
  }
  if (game.cards[index].matched) {
    return `Match: ${name}. ${pairsFound(game)} of ${pairCount(game.size)} pairs found.`;
  }
  return hasMismatch(game)
    ? `Card ${index + 1}, ${name}. No match.`
    : `Card ${index + 1}, ${name}.`;
}
