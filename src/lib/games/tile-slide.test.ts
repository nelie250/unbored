import { describe, expect, it } from "vitest";

import {
  SPACE,
  TILE_SLIDE_LAYOUTS,
  createTileSlideGame,
  directionForKey,
  directionForTile,
  isSolvable,
  isSolved,
  legalMoves,
  mixTiles,
  moveInDirection,
  moveTile,
  slide,
  solvedTiles,
  tileLabel,
  type TileSlideGame,
} from "@/lib/games/tile-slide";
import { TILE_SLIDE_SIZES } from "@/types/games";

/** A small repeatable random source (mulberry32). */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gameWith(tiles: readonly number[]): TileSlideGame {
  return { size: "easy", start: tiles, tiles, moves: 0, lastMove: null };
}

const CENTRE = [1, 2, 3, 4, 0, 5, 7, 8, 6];

describe("moves", () => {
  it("knows the legal moves at a corner, an edge and the centre", () => {
    expect(legalMoves(solvedTiles(3), 3)).toEqual(["down", "right"]);
    expect(legalMoves([1, 0, 2, 3, 4, 5, 6, 7, 8], 3)).toEqual([
      "up",
      "left",
      "right",
    ]);
    expect(legalMoves(CENTRE, 3)).toEqual(["up", "down", "left", "right"]);
  });

  it.each([
    ["up", [1, 2, 3, 4, 8, 5, 7, 0, 6]],
    ["down", [1, 0, 3, 4, 2, 5, 7, 8, 6]],
    ["left", [1, 2, 3, 4, 5, 0, 7, 8, 6]],
    ["right", [1, 2, 3, 0, 4, 5, 7, 8, 6]],
  ] as const)("slides a tile %s into the space", (direction, expected) => {
    expect(slide(CENTRE, 3, direction)).toEqual(expected);
  });

  it("does not slide around the edge of a row", () => {
    const tiles = [1, 2, 3, 0, 4, 5, 6, 7, 8];
    expect(slide(tiles, 3, "right")).toBe(tiles);
  });

  it("counts moves and remembers the last slide", () => {
    const game = gameWith(CENTRE);
    const next = moveTile(game, 5);
    expect(next.tiles).toEqual([1, 2, 3, 4, 5, 0, 7, 8, 6]);
    expect(next.moves).toBe(1);
    expect(next.lastMove).toEqual({ tile: 5, direction: "left" });
    expect(game.tiles).toEqual(CENTRE);
    expect(moveInDirection(game, "left")).toEqual(next);
  });

  it("ignores tiles that are not next to the space", () => {
    const game = gameWith(CENTRE);
    for (const tile of [1, 3, 7, 6, SPACE, 99]) {
      expect(moveTile(game, tile)).toBe(game);
      expect(directionForTile(game, tile)).toBeNull();
    }
  });

  it("labels tiles by whether they can move", () => {
    expect(tileLabel(gameWith(CENTRE), 5)).toBe("Tile 5, can move");
    expect(tileLabel(gameWith(CENTRE), 1)).toBe("Tile 1");
  });

  it("maps arrow keys to the way the tile slides", () => {
    expect(directionForKey("ArrowRight")).toBe("right");
    expect(directionForKey("ArrowUp")).toBe("up");
    expect(directionForKey("Enter")).toBeNull();
  });
});

describe("winning", () => {
  it("is solved only in order with the space last", () => {
    expect(isSolved(solvedTiles(3))).toBe(true);
    expect(isSolved(solvedTiles(4))).toBe(true);
    expect(isSolved([0, 1, 2, 3, 4, 5, 6, 7, 8])).toBe(false);
    expect(isSolved(CENTRE)).toBe(false);
  });

  it("wins with the last slide, then stops", () => {
    const won = moveTile(moveTile(gameWith(CENTRE), 5), 6);
    expect(isSolved(won.tiles)).toBe(true);
    expect(won.moves).toBe(2);
    expect(moveTile(won, 8)).toBe(won);
    expect(moveInDirection(won, "down")).toBe(won);
    expect(tileLabel(won, 8)).toBe("Tile 8");
  });
});

describe("isSolvable", () => {
  it("accepts solved boards and rejects two swapped tiles", () => {
    for (const columns of [3, 4]) {
      const tiles = solvedTiles(columns);
      expect(isSolvable(tiles, columns)).toBe(true);
      [tiles[0], tiles[1]] = [tiles[1], tiles[0]];
      expect(isSolvable(tiles, columns)).toBe(false);
    }
  });

  it("agrees with trying every slide on a 2 by 2 board", () => {
    const reachable = new Set<string>();
    const queue: (readonly number[])[] = [solvedTiles(2)];
    for (let tiles = queue.pop(); tiles; tiles = queue.pop()) {
      const key = tiles.join();
      if (!reachable.has(key)) {
        reachable.add(key);
        for (const move of legalMoves(tiles, 2)) {
          queue.push(slide(tiles, 2, move));
        }
      }
    }

    const orders = (rest: number[]): number[][] =>
      rest.length === 0
        ? [[]]
        : rest.flatMap((tile) =>
            orders(rest.filter((other) => other !== tile)).map((order) => [
              tile,
              ...order,
            ]),
          );
    const all = orders([0, 1, 2, 3]);
    expect(all).toHaveLength(24);
    expect(reachable.size).toBe(12);
    for (const tiles of all) {
      expect(isSolvable(tiles, 2)).toBe(reachable.has(tiles.join()));
    }
  });
});

describe("generated boards", () => {
  it.each(TILE_SLIDE_SIZES)(
    "%s boards are always solvable, mixed and complete",
    (size) => {
      const { columns } = TILE_SLIDE_LAYOUTS[size];
      const complete = solvedTiles(columns).sort((a, b) => a - b);
      const boards = new Set<string>();
      for (let seed = 0; seed < 500; seed += 1) {
        const { tiles, moves } = createTileSlideGame(size, seeded(seed));
        expect(isSolvable(tiles, columns)).toBe(true);
        expect(isSolved(tiles)).toBe(false);
        expect([...tiles].sort((a, b) => a - b)).toEqual(complete);
        expect(moves).toBe(0);
        boards.add(tiles.join());
      }
      expect(boards.size).toBeGreaterThan(490);
    },
  );

  it("never returns a solved board, even when the mixing ends on one", () => {
    // Going round one corner three times gets back to solved after 12 slides.
    const circle = ["down", "right", "up", "left"] as const;
    const aroundTheCorner = () => {
      let tiles: readonly number[] = solvedTiles(3);
      let made = 0;
      return () => {
        const move = circle[made % 4];
        const undo = made === 0 ? null : circle[(made + 1) % 4];
        const options = legalMoves(tiles, 3).filter((other) => other !== undo);
        tiles = slide(tiles, 3, move);
        made += 1;
        return (options.indexOf(move) + 0.5) / options.length;
      };
    };
    let tiles: readonly number[] = solvedTiles(3);
    for (let made = 0; made < 12; made += 1) {
      tiles = slide(tiles, 3, circle[made % 4]);
    }
    expect(isSolved(tiles)).toBe(true);
    expect(mixTiles(3, 12, aroundTheCorner())).toEqual(slide(tiles, 3, "down"));
    expect(isSolved(mixTiles(3, 0, () => 0))).toBe(false);
  });

  it("never undoes its last slide", () => {
    // Undoing would return to the solved board after two slides.
    for (let seed = 0; seed < 50; seed += 1) {
      const tiles = mixTiles(3, 2, seeded(seed));
      expect(tiles.indexOf(SPACE)).not.toBe(8);
      expect(
        tiles.filter((tile, i) => tile !== solvedTiles(3)[i]),
      ).toHaveLength(3);
    }
  });

  it("gives the same board for the same seed", () => {
    expect(createTileSlideGame("normal", seeded(5))).toEqual(
      createTileSlideGame("normal", seeded(5)),
    );
  });

  it("copes with a random source that returns 1", () => {
    expect(
      isSolvable(
        mixTiles(4, 50, () => 1),
        4,
      ),
    ).toBe(true);
  });

  // The browser test plays this same board.
  it("has a known short solution when random is always 0", () => {
    let game = createTileSlideGame("easy", () => 0);
    expect(game.tiles).toEqual([1, 6, 0, 4, 3, 8, 7, 2, 5]);
    for (const tile of [6, 3, 2, 5, 8, 6, 3, 2, 5, 8]) {
      expect(isSolved(game.tiles)).toBe(false);
      game = moveTile(game, tile);
    }
    expect(isSolved(game.tiles)).toBe(true);
    expect(game.moves).toBe(10);
  });
});
