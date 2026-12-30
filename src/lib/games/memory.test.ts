import { describe, expect, it } from "vitest";

import {
  MEMORY_FACE_IDS,
  MEMORY_LAYOUTS,
  cardLabel,
  closeMismatch,
  createMemoryGame,
  describeFlip,
  flipCard,
  hasMismatch,
  isWon,
  pairCount,
  pairsFound,
  type MemoryGame,
} from "@/lib/games/memory";
import { MEMORY_SIZES } from "@/types/games";

/** Leaves the deck in order, so cards 0 and 1 match, then 2 and 3, and so on. */
const unshuffled = () => 0.999999;

/** A small repeatable random source. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

function flipAll(game: MemoryGame, indexes: readonly number[]): MemoryGame {
  return indexes.reduce(flipCard, game);
}

describe("createMemoryGame", () => {
  it.each([
    ["easy", 4, 3],
    ["medium", 4, 4],
    ["hard", 6, 4],
  ] as const)("deals %s as %i by %i", (size, columns, rows) => {
    expect(MEMORY_LAYOUTS[size]).toMatchObject({ columns, rows });
    const game = createMemoryGame(size, seeded(1));
    expect(game.cards).toHaveLength(columns * rows);
    expect(game).toMatchObject({ size, open: [], moves: 0 });
    expect(game.cards.some((card) => card.matched)).toBe(false);
  });

  it("has enough faces for the largest size", () => {
    for (const size of MEMORY_SIZES) {
      expect(MEMORY_FACE_IDS.length).toBeGreaterThanOrEqual(pairCount(size));
    }
  });

  it("is always solvable: every face appears exactly twice", () => {
    for (const size of MEMORY_SIZES) {
      for (let seed = 0; seed < 50; seed += 1) {
        const counts = new Map<string, number>();
        for (const { face } of createMemoryGame(size, seeded(seed)).cards) {
          counts.set(face, (counts.get(face) ?? 0) + 1);
        }
        expect(counts.size).toBe(pairCount(size));
        expect([...counts.values()].every((count) => count === 2)).toBe(true);
      }
    }
  });

  it("gives the same deck for the same random source", () => {
    expect(createMemoryGame("hard", seeded(7))).toEqual(
      createMemoryGame("hard", seeded(7)),
    );
    expect(createMemoryGame("hard", seeded(7))).not.toEqual(
      createMemoryGame("hard", seeded(8)),
    );
  });

  it("copes with a random source that returns 0 or 1", () => {
    for (const value of [0, 1]) {
      const { cards } = createMemoryGame("easy", () => value);
      expect(cards.every((card) => card !== undefined)).toBe(true);
      expect(cards).toHaveLength(12);
    }
  });
});

describe("flipCard", () => {
  const game = createMemoryGame("easy", unshuffled);

  it("opens one card without counting a move", () => {
    const next = flipCard(game, 0);
    expect(next.open).toEqual([0]);
    expect(next.moves).toBe(0);
    expect(game.open).toEqual([]);
  });

  it("keeps a matching pair and counts one move", () => {
    const next = flipAll(game, [0, 1]);
    expect(next.cards[0].matched && next.cards[1].matched).toBe(true);
    expect(next.open).toEqual([]);
    expect(next.moves).toBe(1);
    expect(pairsFound(next)).toBe(1);
  });

  it("leaves a mismatch open until it is closed", () => {
    const next = flipAll(game, [0, 2]);
    expect(hasMismatch(next)).toBe(true);
    expect(next.open).toEqual([0, 2]);
    expect(next.moves).toBe(1);

    const closed = closeMismatch(next);
    expect(closed.open).toEqual([]);
    expect(closed.moves).toBe(1);
    expect(closed.cards.some((card) => card.matched)).toBe(false);
  });

  it("closes a mismatch when a third card is turned", () => {
    const next = flipAll(game, [0, 2, 4]);
    expect(next.open).toEqual([4]);
    expect(next.moves).toBe(1);
  });

  it("ignores open, matched and unknown cards", () => {
    const oneOpen = flipCard(game, 0);
    expect(flipCard(oneOpen, 0)).toBe(oneOpen);

    const mismatch = flipAll(game, [0, 2]);
    expect(flipCard(mismatch, 2)).toBe(mismatch);

    const matched = flipAll(game, [0, 1]);
    expect(flipCard(matched, 1)).toBe(matched);

    expect(flipCard(game, -1)).toBe(game);
    expect(flipCard(game, 99)).toBe(game);
  });

  it("does nothing when there is no mismatch to close", () => {
    const oneOpen = flipCard(game, 0);
    expect(closeMismatch(oneOpen)).toBe(oneOpen);
  });

  it("is won only when every pair is found", () => {
    const almost = flipAll(game, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(isWon(almost)).toBe(false);
    const won = flipAll(almost, [10, 11]);
    expect(isWon(won)).toBe(true);
    expect(won.moves).toBe(6);
  });
});

describe("words for screen readers", () => {
  const game = createMemoryGame("easy", unshuffled);

  it("labels cards by position and state", () => {
    expect(cardLabel(game, 4)).toBe("Card 5, face down");
    expect(cardLabel(flipCard(game, 4), 4)).toBe("Card 5, basketball");
    expect(cardLabel(flipAll(game, [4, 5]), 4)).toBe(
      "Card 5, basketball, matched",
    );
  });

  it("describes each flip", () => {
    expect(describeFlip(flipCard(game, 0), 0)).toBe("Card 1, pencil.");
    expect(describeFlip(flipAll(game, [0, 2]), 2)).toBe(
      "Card 3, open book. No match.",
    );
    expect(describeFlip(flipAll(game, [0, 1]), 1)).toBe(
      "Match: pencil. 1 of 6 pairs found.",
    );
    const won = flipAll(game, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(describeFlip(won, 11)).toBe(
      "Match: coffee cup. You found every pair!",
    );
  });
});
