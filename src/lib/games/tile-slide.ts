import type { RandomSource } from "@/lib/games/shuffle";
import type { TileSlideSize } from "@/types/games";

/** The empty space on the board. */
export const SPACE = 0;

/** The way a tile slides. */
export type SlideDirection = "up" | "down" | "left" | "right";

export interface TileSlideLayout {
  label: string;
  /** Tiles per row, and rows. */
  columns: number;
  /** Random moves made to mix the board up. */
  mixMoves: number;
}

export const TILE_SLIDE_LAYOUTS: Record<TileSlideSize, TileSlideLayout> = {
  easy: { label: "Easy", columns: 3, mixMoves: 80 },
  // The id is older than the label. Saved results use it, so it stays.
  normal: { label: "Medium", columns: 4, mixMoves: 240 },
};

export interface TileSlideGame {
  size: TileSlideSize;
  /** The board as it was dealt. */
  start: readonly number[];
  /** Tile numbers in reading order, with `SPACE` for the gap. */
  tiles: readonly number[];
  moves: number;
  /** The last slide, so the board can animate it. */
  lastMove: { tile: number; direction: SlideDirection } | null;
}

/** 1, 2, 3 ... with the space last. */
export function solvedTiles(columns: number): number[] {
  const count = columns * columns;
  return Array.from({ length: count }, (_, index) => (index + 1) % count);
}

export function isSolved(tiles: readonly number[]): boolean {
  return tiles.every((tile, index) => tile === (index + 1) % tiles.length);
}

/**
 * Whether sliding can ever solve this order. Exactly half of all orders can.
 *
 * An inversion is a larger tile before a smaller one. A sideways slide keeps
 * the count; an up or down slide passes `columns - 1` tiles. So with an odd
 * width the count stays even, and with an even width the count plus the row of
 * the space, counted from the bottom starting at 1, stays odd.
 */
export function isSolvable(tiles: readonly number[], columns: number): boolean {
  const numbers = tiles.filter((tile) => tile !== SPACE);
  let inversions = 0;
  numbers.forEach((tile, index) => {
    inversions += numbers.slice(index + 1).filter((next) => next < tile).length;
  });
  if (columns % 2 === 1) {
    return inversions % 2 === 0;
  }
  const spaceRow = Math.floor(tiles.indexOf(SPACE) / columns);
  return (inversions + columns - spaceRow) % 2 === 1;
}

/** Where the tile that would slide in `direction` is, or null at an edge. */
function sourceIndex(
  tiles: readonly number[],
  columns: number,
  direction: SlideDirection,
): number | null {
  const space = tiles.indexOf(SPACE);
  const column = space % columns;
  switch (direction) {
    case "up":
      return space + columns < tiles.length ? space + columns : null;
    case "down":
      return space >= columns ? space - columns : null;
    case "left":
      return column < columns - 1 ? space + 1 : null;
    case "right":
      return column > 0 ? space - 1 : null;
  }
}

const DIRECTIONS: readonly SlideDirection[] = ["up", "down", "left", "right"];

const OPPOSITE: Record<SlideDirection, SlideDirection> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

/** Every slide that is possible now. */
export function legalMoves(
  tiles: readonly number[],
  columns: number,
): SlideDirection[] {
  return DIRECTIONS.filter(
    (direction) => sourceIndex(tiles, columns, direction) !== null,
  );
}

/** Slides one tile; an impossible slide returns the same tiles. */
export function slide(
  tiles: readonly number[],
  columns: number,
  direction: SlideDirection,
): readonly number[] {
  const from = sourceIndex(tiles, columns, direction);
  if (from === null) {
    return tiles;
  }
  const next = [...tiles];
  next[tiles.indexOf(SPACE)] = tiles[from];
  next[from] = SPACE;
  return next;
}

/**
 * Mixes a solved board with random legal slides, so it can always be solved.
 * It never undoes the slide it just made, and never returns a solved board.
 */
export function mixTiles(
  columns: number,
  mixMoves: number,
  random: RandomSource,
): readonly number[] {
  let tiles: readonly number[] = solvedTiles(columns);
  let last: SlideDirection | null = null;
  // One more slide always leaves a solved board, so this ends.
  for (let made = 0; made < mixMoves || isSolved(tiles); made += 1) {
    const undo: SlideDirection | null = last && OPPOSITE[last];
    const options: SlideDirection[] = legalMoves(tiles, columns).filter(
      (move) => move !== undo,
    );
    const picked = Math.min(
      options.length - 1,
      Math.floor(random() * options.length),
    );
    last = options[picked];
    tiles = slide(tiles, columns, last);
  }
  return tiles;
}

export function createTileSlideGame(
  size: TileSlideSize,
  random: RandomSource,
): TileSlideGame {
  const { columns, mixMoves } = TILE_SLIDE_LAYOUTS[size];
  const start = mixTiles(columns, mixMoves, random);
  return { size, start, tiles: start, moves: 0, lastMove: null };
}

/** The same board from the start. */
export function restartTileSlide(game: TileSlideGame): TileSlideGame {
  return { ...game, tiles: game.start, moves: 0, lastMove: null };
}

/** Slides a tile and counts the move. A solved or blocked board stays as is. */
export function moveInDirection(
  game: TileSlideGame,
  direction: SlideDirection,
): TileSlideGame {
  const { columns } = TILE_SLIDE_LAYOUTS[game.size];
  const from = sourceIndex(game.tiles, columns, direction);
  if (from === null || isSolved(game.tiles)) {
    return game;
  }
  return {
    ...game,
    tiles: slide(game.tiles, columns, direction),
    moves: game.moves + 1,
    lastMove: { tile: game.tiles[from], direction },
  };
}

/** The way this tile can slide, or null when it is not next to the space. */
export function directionForTile(
  game: TileSlideGame,
  tile: number,
): SlideDirection | null {
  const { columns } = TILE_SLIDE_LAYOUTS[game.size];
  if (tile === SPACE || isSolved(game.tiles)) {
    return null;
  }
  return (
    DIRECTIONS.find((direction) => {
      const from = sourceIndex(game.tiles, columns, direction);
      return from !== null && game.tiles[from] === tile;
    }) ?? null
  );
}

export function moveTile(game: TileSlideGame, tile: number): TileSlideGame {
  const direction = directionForTile(game, tile);
  return direction === null ? game : moveInDirection(game, direction);
}

/** An arrow key slides a tile the way the arrow points. */
export function directionForKey(key: string): SlideDirection | null {
  switch (key) {
    case "ArrowUp":
      return "up";
    case "ArrowDown":
      return "down";
    case "ArrowLeft":
      return "left";
    case "ArrowRight":
      return "right";
    default:
      return null;
  }
}

export function tileLabel(game: TileSlideGame, tile: number): string {
  return directionForTile(game, tile) === null
    ? `Tile ${tile}`
    : `Tile ${tile}, can move`;
}
