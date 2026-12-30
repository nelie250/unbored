import { describe, expect, it } from "vitest";

import { WORDS } from "@/data/words";
import { hasRudeRun } from "@/lib/games/rude-letters";
import { shuffle } from "@/lib/games/shuffle";
import {
  HINTS_PER_WORD,
  WORDS_PER_ROUND,
  acceptedWords,
  answerText,
  checkAnswer,
  createPuzzle,
  createWordScrambleGame,
  pickWords,
  placeLetter,
  revealLetter,
  shuffleAgain,
  skipWord,
  takeBackLast,
  takeBackLetter,
  typeLetter,
  type WordPuzzle,
  type WordScrambleGame,
} from "@/lib/games/word-scramble";
import { WORD_LEVELS } from "@/types/games";

/** A small repeatable random source. */
function seeded(seed: number): () => number {
  let state = seed + 1;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function gameWith(words: string[]): WordScrambleGame {
  return {
    level: "medium",
    words,
    index: 0,
    puzzle: createPuzzle(words[0], seeded(1)),
    solved: 0,
    hints: 0,
    done: false,
  };
}

const type = (game: WordScrambleGame, text: string) =>
  [...text].reduce(typeLetter, game);
const shown = ({ word, order }: WordPuzzle) =>
  order.map((id) => word[id]).join("");
const answer = (game: WordScrambleGame) => answerText(game.puzzle);

const EVERY_WORD = WORD_LEVELS.flatMap((level) => WORDS[level]);

describe("scrambling", () => {
  it("always finds a clean scramble for every word", () => {
    // The last source leaves every shuffle unchanged, the hardest case.
    const sources = [seeded(1), seeded(2), seeded(3), () => 0, () => 0.999999];
    for (const word of EVERY_WORD) {
      for (const random of sources) {
        const puzzle = createPuzzle(word, random);
        expect([...shown(puzzle)].sort()).toEqual([...word].sort());
        expect(acceptedWords(word)).not.toContain(shown(puzzle));
        expect(hasRudeRun(shown(puzzle)), shown(puzzle)).toBe(false);
      }
    }
  });

  it("shuffles again when a scramble has a rude run of letters", () => {
    // The first shuffle from this seed is what players used to see.
    const seed = 16219;
    const before = shuffle([..."sunlight"], seeded(seed)).join("");
    expect(hasRudeRun(before)).toBe(true);

    const puzzle = createPuzzle("sunlight", seeded(seed));
    expect(hasRudeRun(shown(puzzle))).toBe(false);
    expect([...shown(puzzle)].sort()).toEqual([..."sunlight"].sort());
  });

  it("keeps rude runs out when the player shuffles again", () => {
    const random = seeded(11);
    let game = type(gameWith(["sunlight"]), "u");
    for (let times = 0; times < 500; times += 1) {
      game = shuffleAgain(game, random);
      expect(hasRudeRun(shown(game.puzzle))).toBe(false);
    }
  });

  it("shuffles again into a new order, keeping the answer", () => {
    for (const random of [seeded(4), () => 0.999999]) {
      let game = type(gameWith(["planet"]), "pl");
      for (let times = 0; times < 20; times += 1) {
        const next = shuffleAgain(game, random);
        const free = ({ puzzle }: WordScrambleGame) =>
          puzzle.order.filter((id) => !puzzle.placed.includes(id)).join();
        expect(free(next)).not.toBe(free(game));
        expect(shown(next.puzzle)).not.toBe("planet");
        expect(answer(next)).toBe("pl");
        expect(next.hints).toBe(0);
        game = next;
      }
    }
  });

  it("does not shuffle when one letter is left", () => {
    const game = type(gameWith(["planet"]), "plane");
    expect(shuffleAgain(game, seeded(1))).toBe(game);
  });
});

describe("picking words", () => {
  it.each(WORD_LEVELS)(
    "%s rounds never repeat a word or its letters",
    (level) => {
      for (let seed = 0; seed < 200; seed += 1) {
        const { words } = createWordScrambleGame(level, seeded(seed));
        const letters = words.map((word) => [...word].sort().join(""));
        expect(words).toHaveLength(WORDS_PER_ROUND);
        expect(new Set(letters).size).toBe(WORDS_PER_ROUND);
        expect(words.every((word) => WORDS[level].includes(word))).toBe(true);
      }
    },
  );

  it("takes only one of two words with the same letters", () => {
    expect(pickWords(["listen", "silent"], 2, seeded(1))).toHaveLength(1);
  });

  it("gives the same round for the same seed", () => {
    expect(createWordScrambleGame("hard", seeded(9))).toEqual(
      createWordScrambleGame("hard", seeded(9)),
    );
  });
});

describe("building the answer", () => {
  it("places, types and takes back letters", () => {
    let game = gameWith(["letter"]);
    game = placeLetter(game, 0);
    game = type(game, "Ett");
    expect(answer(game)).toBe("lett");
    // Both tiles with a T are used now.
    expect(typeLetter(game, "t")).toBe(game);
    expect(typeLetter(game, "z")).toBe(game);
    expect(placeLetter(game, 0)).toBe(game);
    expect(placeLetter(game, 99)).toBe(game);

    game = takeBackLetter(game, 0);
    expect(answer(game)).toBe("ett");
    expect(takeBackLetter(game, 0)).toBe(game);
    game = takeBackLast(game);
    expect(answer(game)).toBe("et");
    const empty = gameWith(["letter"]);
    expect(takeBackLast(empty)).toBe(empty);
  });
});

describe("checking", () => {
  it("wants every letter, then the right order", () => {
    const game = gameWith(["planet", "rabbit"]);
    expect(checkAnswer(type(game, "plan"), seeded(1)).outcome).toBe(
      "incomplete",
    );
    const wrong = type(game, "plante");
    expect(checkAnswer(wrong, seeded(1))).toEqual({
      game: wrong,
      outcome: "wrong",
    });
    const { game: next, outcome } = checkAnswer(
      type(game, "planet"),
      seeded(1),
    );
    expect(outcome).toBe("solved");
    expect(next).toMatchObject({ solved: 1, index: 1, done: false });
    expect(next.puzzle).toMatchObject({
      word: "rabbit",
      placed: [],
      hintsLeft: HINTS_PER_WORD,
    });
  });

  it("accepts any listed word made from exactly the same letters", () => {
    expect(acceptedWords("listen")).toContain("silent");
    expect(acceptedWords("planet")).toEqual(["planet"]);
    for (const [word, other] of [
      ["listen", "silent"],
      ["silent", "listen"],
      ["night", "thing"],
    ]) {
      const game = type(gameWith([word]), other);
      expect(checkAnswer(game, seeded(1)).outcome).toBe("solved");
    }
  });

  it("skips without counting, and ends after the last word", () => {
    const second = skipWord(gameWith(["planet", "rabbit"]), seeded(1));
    expect(second).toMatchObject({ index: 1, solved: 0, done: false });
    const { game: done } = checkAnswer(type(second, "rabbit"), seeded(1));
    expect(done).toMatchObject({ index: 1, solved: 1, done: true });
    expect(skipWord(done, seeded(1))).toBe(done);
    expect(takeBackLast(done)).toBe(done);
    expect(revealLetter(done)).toBe(done);
    expect(shuffleAgain(done, seeded(1))).toBe(done);
  });
});

describe("revealing a letter", () => {
  it("adds the next right letter, at most twice per word", () => {
    let game = revealLetter(gameWith(["planet", "rabbit"]));
    expect(answer(game)).toBe("p");
    game = revealLetter(game);
    expect(answer(game)).toBe("pl");
    expect(game.hints).toBe(2);
    expect(game.puzzle.hintsLeft).toBe(0);
    expect(revealLetter(game)).toBe(game);

    const next = revealLetter(skipWord(game, seeded(1)));
    expect(next.hints).toBe(3);
    expect(next.puzzle.hintsLeft).toBe(1);
  });

  it("keeps the right start and gives wrong letters back", () => {
    expect(answer(revealLetter(type(gameWith(["planet"]), "plte")))).toBe(
      "pla",
    );
  });

  it("follows the accepted word the player is building", () => {
    expect(answer(revealLetter(type(gameWith(["listen"]), "sil")))).toBe(
      "sile",
    );
  });

  it("is not spent on an answer that is already right", () => {
    const game = type(gameWith(["listen"]), "silent");
    expect(revealLetter(game)).toBe(game);
  });
});
