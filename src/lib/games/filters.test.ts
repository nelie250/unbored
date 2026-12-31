import { describe, expect, it } from "vitest";

import { GAMES } from "@/lib/games/catalog";
import {
  GAME_FILTERS,
  filterGames,
  type GameFilter,
} from "@/lib/games/filters";

const idsFor = (filter: GameFilter, favourites: string[] = []) =>
  filterGames(GAMES, filter, favourites).map((game) => game.id);

describe("filterGames", () => {
  it.each<[GameFilter, string[]]>([
    ["all", GAMES.map((game) => game.id)],
    ["relaxing", ["memory-match", "goodnight-windows", "pixel-picture"]],
    [
      "brain-teaser",
      ["tile-slide", "mini-sudoku", "goodnight-windows", "pixel-picture"],
    ],
    ["words", ["word-scramble"]],
    ["quick", ["memory-match", "word-scramble"]],
    ["favourites", []],
  ])("shows the right games for: %s", (filter, ids) => {
    expect(idsFor(filter)).toEqual(ids);
  });

  it("shows favourites in the order of the list, without unknown ones", () => {
    expect(idsFor("favourites", ["pixel-picture", "chess", "memory-match"]))
      // Not in the order they were chosen.
      .toEqual(["memory-match", "pixel-picture"]);
  });

  it("ignores favourites for the other filters", () => {
    expect(idsFor("words", ["pixel-picture"])).toEqual(["word-scramble"]);
  });

  it("finds a game for every filter but Favourites", () => {
    for (const { id } of GAME_FILTERS) {
      if (id !== "favourites") {
        expect(idsFor(id).length, id).toBeGreaterThan(0);
      }
    }
  });

  it("puts every game under at least one kind", () => {
    for (const game of GAMES) {
      expect(game.kinds.length, game.id).toBeGreaterThan(0);
    }
  });
});
