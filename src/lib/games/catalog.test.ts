import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { GAMES, formatDifficulty, gameHref } from "@/lib/games/catalog";
import { APP_SHELL_URLS } from "@/lib/sw";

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

  it("describes the difficulty", () => {
    expect(formatDifficulty(["Easy", "Hard"])).toBe("Easy to Hard");
    expect(formatDifficulty(["Medium", "Medium"])).toBe("Medium");
  });
});
