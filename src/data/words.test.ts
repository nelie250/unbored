import { describe, expect, it } from "vitest";

import { WORDS } from "@/data/words";
import {
  WORDS_PER_ROUND,
  WORD_LEVEL_INFO,
  pickWords,
} from "@/lib/games/word-scramble";
import { WORD_LEVELS } from "@/types/games";

describe("word list", () => {
  it.each(WORD_LEVELS)(
    "%s words are lowercase and the right length",
    (level) => {
      const { minLetters, maxLetters } = WORD_LEVEL_INFO[level];
      for (const word of WORDS[level]) {
        expect(word).toMatch(/^[a-z]+$/);
        expect(word.length, word).toBeGreaterThanOrEqual(minLetters);
        expect(word.length, word).toBeLessThanOrEqual(maxLetters);
      }
    },
  );

  it("has no duplicates", () => {
    const words = WORD_LEVELS.flatMap((level) => WORDS[level]);
    expect(words.filter((word, i) => words.indexOf(word) !== i)).toEqual([]);
  });

  it.each(WORD_LEVELS)("%s has at least 3 rounds without repeats", (level) => {
    // Counts words made from the same letters once, as a round does.
    expect(
      pickWords(WORDS[level], Infinity, () => 0).length,
    ).toBeGreaterThanOrEqual(3 * WORDS_PER_ROUND);
  });
});
