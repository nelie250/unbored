import { describe, expect, it } from "vitest";

import { allStepsDone, formatStepProgress, toggleStep } from "@/lib/checklist";

describe("checklist", () => {
  it("ticks and unticks a step without changing the input", () => {
    const ticked = [0];
    expect(toggleStep(ticked, 2)).toEqual([0, 2]);
    expect(toggleStep([0, 2], 0)).toEqual([2]);
    expect(ticked).toEqual([0]);
  });

  it("knows when every step is done", () => {
    expect(allStepsDone([0, 1], 3)).toBe(false);
    expect(allStepsDone([2, 0, 1], 3)).toBe(true);
    expect(allStepsDone([], 0)).toBe(false);
  });

  it("formats the progress", () => {
    expect(formatStepProgress([0, 2], 3)).toBe("2 of 3 done");
  });
});
