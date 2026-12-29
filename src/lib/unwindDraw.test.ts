import { describe, expect, it } from "vitest";

import type { LightPoint } from "@/lib/unwind";
import { ribbonsOf } from "@/lib/unwindDraw";

function point(stroke: number, bornAt: number): LightPoint {
  return { stroke, radius: 0.5, angle: 0, bornAt };
}

describe("ribbonsOf", () => {
  it("cuts a stroke into ribbons that share their end points", () => {
    const line = [0, 100, 200, 300, 400, 500].map((time) => point(0, time));
    const times = ribbonsOf(line).map((part) => part.map((p) => p.bornAt));
    expect(times).toEqual([
      [0, 100, 200, 300, 400],
      [400, 500],
    ]);
  });

  it("never joins two different strokes and skips single points", () => {
    const ribbons = ribbonsOf([
      point(0, 0),
      point(0, 50),
      point(1, 60),
      point(2, 70),
      point(2, 90),
    ]);
    expect(ribbons.map((part) => part[0].stroke)).toEqual([0, 2]);
    expect(ribbonsOf([])).toEqual([]);
  });
});
