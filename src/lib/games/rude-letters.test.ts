import { expect, it } from "vitest";

import { hasRudeRun } from "@/lib/games/rude-letters";

it("finds a rude run anywhere, in any case, but not split letters", () => {
  expect(hasRudeRun("xxcrapxx")).toBe(true);
  expect(hasRudeRun("CRAP")).toBe(true);
  expect(hasRudeRun("crxap")).toBe(false);
  expect(hasRudeRun("tlanpe")).toBe(false);
  expect(hasRudeRun("")).toBe(false);
});
