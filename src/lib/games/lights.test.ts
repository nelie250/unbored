import { describe, expect, it } from "vitest";

import {
  LIGHTS_LAYOUTS,
  affectedLights,
  allOff,
  createLightsGame,
  giveHint,
  lightLabel,
  pressLight,
  solveLights,
  toggleLights,
  type Lights,
  type LightsGame,
} from "@/lib/games/lights";
import { LIGHTS_SIZES } from "@/types/games";

/**
 * A small repeatable random source (mulberry32). Its first number already
 * varies between neighbouring seeds, and that one decides how many presses
 * make a puzzle.
 */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pressAll = (lights: Lights, columns: number, presses: number[]) =>
  presses.reduce((board, index) => toggleLights(board, columns, index), lights);

const fromMask = (mask: number, count: number): boolean[] =>
  Array.from({ length: count }, (_, index) => (mask & (1 << index)) !== 0);

/**
 * Brute force: tries every set of presses and keeps the fewest for each board
 * it leads to. Boards it never reaches cannot be solved.
 */
function fewestPresses(columns: number): Map<number, number> {
  const count = columns * columns;
  const effects = Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns);
    const column = index % columns;
    let mask = 0;
    for (let other = 0; other < count; other += 1) {
      const distance =
        Math.abs(Math.floor(other / columns) - row) +
        Math.abs((other % columns) - column);
      mask |= distance <= 1 ? 1 << other : 0;
    }
    return mask;
  });
  const fewest = new Map<number, number>();
  for (let presses = 0; presses < 1 << count; presses += 1) {
    let board = 0;
    let used = 0;
    for (let index = 0; index < count; index += 1) {
      if ((presses & (1 << index)) !== 0) {
        board ^= effects[index];
        used += 1;
      }
    }
    fewest.set(board, Math.min(used, fewest.get(board) ?? Infinity));
  }
  return fewest;
}

function gameWith(lights: Lights): LightsGame {
  return {
    size: "easy",
    start: lights,
    lights,
    par: 1,
    moves: 0,
    hints: 0,
    hinted: null,
  };
}

describe("pressing", () => {
  it("affects a light and its neighbours, but not around the edges", () => {
    const sorted = (index: number) =>
      affectedLights(index, 3).sort((a, b) => a - b);
    expect(sorted(4)).toEqual([1, 3, 4, 5, 7]);
    expect(sorted(0)).toEqual([0, 1, 3]);
    expect(sorted(5)).toEqual([2, 4, 5, 8]);
    expect(sorted(6)).toEqual([3, 6, 7]);
  });

  it("counts moves, clears the hint and stops when all is off", () => {
    const start = gameWith(pressAll(fromMask(0, 9), 3, [4, 0]));
    const hinted = giveHint(start);
    const next = pressLight(hinted, 4);
    expect(next).toMatchObject({ moves: 1, hints: 1, hinted: null });
    expect(start.moves).toBe(0);
    expect(pressLight(next, 9)).toBe(next);
    expect(pressLight(next, -1)).toBe(next);
    const won = pressLight(next, 0);
    expect(allOff(won.lights)).toBe(true);
    expect(won.moves).toBe(2);
    expect(pressLight(won, 3)).toBe(won);
    expect(giveHint(won)).toBe(won);
  });
});

describe("solver", () => {
  it.each([
    [3, 512],
    [4, 4096],
  ])(
    "matches brute force on every board %i wide, where %i can be solved",
    (columns, solvable) => {
      const count = columns * columns;
      const fewest = fewestPresses(columns);
      expect(fewest.size).toBe(solvable);
      // Collected first, because an expect for each of 65,536 boards is slow.
      const mistakes: number[] = [];
      for (let mask = 0; mask < 1 << count; mask += 1) {
        const lights = fromMask(mask, count);
        const solution = solveLights(lights, columns);
        const right =
          solution === null
            ? !fewest.has(mask)
            : solution.length === fewest.get(mask) &&
              allOff(pressAll(lights, columns, solution));
        if (!right) {
          mistakes.push(mask);
        }
      }
      expect(mistakes).toEqual([]);
    },
  );

  it("knows that most 5 by 5 boards cannot be solved", () => {
    const random = seeded(1);
    let solved = 0;
    for (let board = 0; board < 400; board += 1) {
      const lights = Array.from({ length: 25 }, () => random() < 0.5);
      const solution = solveLights(lights, 5);
      if (solution !== null) {
        solved += 1;
        expect(allOff(pressAll(lights, 5, solution))).toBe(true);
      }
    }
    // One in four can.
    expect(solved).toBeGreaterThan(60);
    expect(solved).toBeLessThan(140);
  });

  it("never needs more than 15 presses on 5 by 5, a known limit", () => {
    const random = seeded(2);
    for (let board = 0; board < 300; board += 1) {
      const presses = [...Array(25).keys()].filter(() => random() < 0.5);
      const lights = pressAll(fromMask(0, 25), 5, presses);
      const solution = solveLights(lights, 5);
      expect(solution?.length).toBeLessThanOrEqual(
        Math.min(15, presses.length),
      );
    }
  });
});

describe("generated puzzles", () => {
  it.each(LIGHTS_SIZES)("%s puzzles can be solved in par", (size) => {
    const { columns, minPar } = LIGHTS_LAYOUTS[size];
    const boards = new Set<string>();
    const pars = new Set<number>();
    for (let seed = 0; seed < 300; seed += 1) {
      const { lights, par } = createLightsGame(size, seeded(seed));
      const solution = solveLights(lights, columns);
      expect(allOff(lights)).toBe(false);
      expect(solution).toHaveLength(par);
      expect(allOff(pressAll(lights, columns, solution ?? []))).toBe(true);
      expect(par).toBeGreaterThanOrEqual(minPar);
      boards.add(lights.join());
      pars.add(par);
    }
    expect(pars.size).toBeGreaterThanOrEqual(3);
    expect(boards.size).toBeGreaterThan(size === "easy" ? 100 : 250);
  });

  it("copes with the ends of the random range", () => {
    for (const size of LIGHTS_SIZES) {
      for (const random of [() => 0, () => 0.5, () => 1]) {
        expect(allOff(createLightsGame(size, random).lights)).toBe(false);
      }
    }
  });

  it("gives the same puzzle for the same seed", () => {
    expect(createLightsGame("hard", seeded(4))).toEqual(
      createLightsGame("hard", seeded(4)),
    );
  });
});

describe("hints", () => {
  it.each(LIGHTS_SIZES)("lead to par on %s", (size) => {
    for (let seed = 0; seed < 30; seed += 1) {
      let game = createLightsGame(size, seeded(seed));
      while (!allOff(game.lights) && game.moves <= game.par) {
        game = giveHint(game);
        // The same hint again is free.
        expect(giveHint(game)).toBe(game);
        game = pressLight(game, game.hinted ?? -1);
      }
      expect(game.moves).toBe(game.par);
      expect(game.hints).toBe(game.par);
    }
  });

  it("start from the board as it is now", () => {
    const start = gameWith(pressAll(fromMask(0, 9), 3, [2]));
    const game = giveHint(pressLight(start, 7));
    expect([2, 7]).toContain(game.hinted);
    expect(pressLight(game, game.hinted!).lights).not.toEqual(game.lights);
  });
});

it("labels lights for screen readers", () => {
  const game = giveHint(gameWith(pressAll(fromMask(0, 9), 3, [5])));
  expect(lightLabel(game, 5)).toBe("Row 2, column 3, on, hint");
  expect(lightLabel(game, 2)).toBe("Row 1, column 3, on");
  expect(lightLabel(game, 0)).toBe("Row 1, column 1, off");
});
