import { levelLabel } from "@/lib/games/play";
import { levelsOf } from "@/lib/games/records";
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  GAMES,
  formatDifficulty,
  gameById,
  gameByKey,
  gameHref,
} from "@/lib/games/catalog";
import { APP_SHELL_URLS } from "@/lib/sw";
import { GAME_IDS, GAME_LEVELS, type GameKey } from "@/types/games";

describe("game catalog", () => {
  it("has unique kebab-case ids", () => {
    const ids = GAMES.map((game) => game.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  });

  it("has a page, saved for offline use, for every playable game only", () => {
    for (const game of GAMES) {
      expect(existsSync(`src/app/play/${game.id}/page.tsx`)).toBe(
        game.playable,
      );
      expect(
        (APP_SHELL_URLS as readonly string[]).includes(gameHref(game)),
      ).toBe(game.playable);
    }
  });

  it("finds every game by its page id and by its key", () => {
    expect(GAMES.map((game) => game.id).toSorted()).toEqual(
      [...GAME_IDS].toSorted(),
    );
    for (const id of GAME_IDS) {
      expect(gameById(id)?.id).toBe(id);
    }
    for (const key of Object.keys(GAME_LEVELS) as GameKey[]) {
      expect(gameByKey(key).key).toBe(key);
    }
    expect(gameById("chess")).toBeUndefined();
  });

  it("describes every game in one short line", () => {
    for (const game of GAMES) {
      expect(game.description.length, game.id).toBeLessThanOrEqual(28);
    }
  });

  it("describes the difficulty", () => {
    expect(formatDifficulty(["Easy", "Hard"])).toBe("Easy to Hard");
    expect(formatDifficulty(["Medium", "Medium"])).toBe("Medium");
  });
});

it("uses only the level names Easy, Medium and Hard in the app", () => {
  const names = GAMES.flatMap(({ difficulty }) => [...difficulty]);
  const labels = GAMES.flatMap(({ key }) =>
    levelsOf(key).map((level) => levelLabel({ game: key, level })),
  );
  for (const name of [...names, ...labels]) {
    expect(name).toMatch(/^(\d by \d )?(Easy|Medium|Hard)$/);
  }
});
