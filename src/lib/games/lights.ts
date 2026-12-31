import { shuffle, type RandomSource } from "@/lib/games/shuffle";
import type { LightsSize } from "@/types/games";

export interface LightsLayout {
  label: string;
  /** Lights per row, and rows. */
  columns: number;
  /** How many different lights to press to make a puzzle: fewest and most. */
  mix: readonly [number, number];
  /** Puzzles with a lower par get more presses. */
  minPar: number;
}

export const LIGHTS_LAYOUTS: Record<LightsSize, LightsLayout> = {
  easy: { label: "Easy", columns: 3, mix: [3, 5], minPar: 3 },
  medium: { label: "Medium", columns: 4, mix: [5, 8], minPar: 4 },
  hard: { label: "Hard", columns: 5, mix: [8, 13], minPar: 6 },
};

/** True for each light that is on, in reading order. */
export type Lights = readonly boolean[];

export interface LightsGame {
  size: LightsSize;
  /** The lights as they were dealt. */
  start: Lights;
  lights: Lights;
  /** The fewest presses that solve the starting board. */
  par: number;
  moves: number;
  hints: number;
  /** The light a hint points at, until the next press. */
  hinted: number | null;
}

/** The light itself and its neighbours up, down, left and right. */
export function affectedLights(index: number, columns: number): number[] {
  const column = index % columns;
  return [
    index,
    ...(index >= columns ? [index - columns] : []),
    ...(index + columns < columns * columns ? [index + columns] : []),
    ...(column > 0 ? [index - 1] : []),
    ...(column < columns - 1 ? [index + 1] : []),
  ];
}

export function toggleLights(
  lights: Lights,
  columns: number,
  index: number,
): Lights {
  const affected = affectedLights(index, columns);
  return lights.map((on, light) => (affected.includes(light) ? !on : on));
}

export function allOff(lights: Lights): boolean {
  return !lights.includes(true);
}

function countBits(mask: number): number {
  let count = 0;
  for (let rest = mask; rest !== 0; rest &= rest - 1) {
    count += 1;
  }
  return count;
}

/**
 * The fewest presses that switch everything off, or null when nothing does.
 *
 * Order does not matter and pressing twice does nothing, so each light is
 * either pressed or not. That gives one equation per light, where adding means
 * "exclusive or": the presses that affect it must add up to its state. An
 * equation is kept as bits: one for each press, then one for the state.
 */
export function solveLights(lights: Lights, columns: number): number[] | null {
  const count = columns * columns;
  const stateBit = 1 << count;
  const rows = lights.map((on, light) =>
    affectedLights(light, columns).reduce(
      (row, press) => row | (1 << press),
      on ? stateBit : 0,
    ),
  );

  // Gauss-Jordan elimination: afterwards row n alone decides press pivots[n].
  const pivots: number[] = [];
  for (let press = 0; press < count; press += 1) {
    const top = pivots.length;
    const found = rows.findIndex(
      (row, index) => index >= top && (row & (1 << press)) !== 0,
    );
    if (found >= 0) {
      [rows[top], rows[found]] = [rows[found], rows[top]];
      for (let index = 0; index < rows.length; index += 1) {
        if (index !== top && (rows[index] & (1 << press)) !== 0) {
          rows[index] ^= rows[top];
        }
      }
      pivots.push(press);
    }
  }
  if (rows.slice(pivots.length).some((row) => row !== 0)) {
    return null;
  }

  const base = pivots.reduce(
    (mask, press, row) =>
      (rows[row] & stateBit) === 0 ? mask : mask | (1 << press),
    0,
  );
  // Each press without its own row is a free choice that brings others along.
  // There are 4 on a 4 by 4 board and 2 on 5 by 5, so trying all is quick.
  const choices = Array.from({ length: count }, (_, press) => press)
    .filter((press) => !pivots.includes(press))
    .map((free) =>
      pivots.reduce(
        (mask, press, row) =>
          (rows[row] & (1 << free)) === 0 ? mask : mask | (1 << press),
        1 << free,
      ),
    );
  const solutions = choices.reduce(
    (masks, choice) => [...masks, ...masks.map((mask) => mask ^ choice)],
    [base],
  );
  const best = solutions.reduce((a, b) =>
    countBits(b) < countBits(a) ? b : a,
  );
  return Array.from({ length: count }, (_, press) => press).filter(
    (press) => (best & (1 << press)) !== 0,
  );
}

/**
 * Starts with everything off and presses different random lights, so pressing
 * the same ones again always solves it. The board is never all off.
 */
export function createLightsGame(
  size: LightsSize,
  random: RandomSource,
): LightsGame {
  const { columns, mix, minPar } = LIGHTS_LAYOUTS[size];
  const [fewest, most] = mix;
  const presses = Math.min(
    most,
    fewest + Math.floor(random() * (most - fewest + 1)),
  );
  const order = shuffle(
    Array.from({ length: columns * columns }, (_, index) => index),
    random,
  );

  let lights: Lights = order.map(() => false);
  let par = 0;
  for (const [made, index] of order.entries()) {
    if (made >= presses && par >= minPar) {
      break;
    }
    lights = toggleLights(lights, columns, index);
    par = solveLights(lights, columns)?.length ?? 0;
  }
  if (allOff(lights)) {
    // In case the presses cancelled out: one press always switches some on.
    lights = toggleLights(lights, columns, order[0]);
    par = 1;
  }
  return {
    size,
    start: lights,
    lights,
    par,
    moves: 0,
    hints: 0,
    hinted: null,
  };
}

/** The same board from the start. */
export function restartLights(game: LightsGame): LightsGame {
  return { ...game, lights: game.start, moves: 0, hints: 0, hinted: null };
}

/** Presses one light. Nothing happens once the puzzle is solved. */
export function pressLight(game: LightsGame, index: number): LightsGame {
  const { columns } = LIGHTS_LAYOUTS[game.size];
  if (allOff(game.lights) || index < 0 || index >= game.lights.length) {
    return game;
  }
  return {
    ...game,
    lights: toggleLights(game.lights, columns, index),
    moves: game.moves + 1,
    hinted: null,
  };
}

/**
 * Points at one light from a shortest solution of the board as it is now.
 * Asking again before the next press gives the same hint and is not counted.
 */
export function giveHint(game: LightsGame): LightsGame {
  if (game.hinted !== null) {
    return game;
  }
  const { columns } = LIGHTS_LAYOUTS[game.size];
  const next = solveLights(game.lights, columns)?.at(0);
  return next === undefined
    ? game
    : { ...game, hinted: next, hints: game.hints + 1 };
}

/** "Row 2, column 3" */
export function lightPlace(game: LightsGame, index: number): string {
  const { columns } = LIGHTS_LAYOUTS[game.size];
  return `Row ${Math.floor(index / columns) + 1}, column ${(index % columns) + 1}`;
}

/** "Row 2, column 3, on" */
export function lightLabel(game: LightsGame, index: number): string {
  const state = game.lights[index] ? "on" : "off";
  const hint = game.hinted === index ? ", hint" : "";
  return `${lightPlace(game, index)}, ${state}${hint}`;
}
