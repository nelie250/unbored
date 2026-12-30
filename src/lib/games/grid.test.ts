import { expect, it } from "vitest";

import { nextGridIndex } from "@/lib/games/grid";

// A 4 x 3 grid:  0 1 2 3 / 4 5 6 7 / 8 9 10 11
it.each([
  [5, "ArrowLeft", 4],
  [5, "ArrowRight", 6],
  [5, "ArrowUp", 1],
  [5, "ArrowDown", 9],
  [5, "Home", 4],
  [5, "End", 7],
  [4, "ArrowLeft", 4],
  [7, "ArrowRight", 7],
  [2, "ArrowUp", 2],
  [10, "ArrowDown", 10],
  [11, "ArrowRight", 11],
  [5, "a", null],
])("from %i, %s goes to %s", (index, key, expected) => {
  expect(nextGridIndex(index, key, 4, 12)).toBe(expected);
});
