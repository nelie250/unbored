import { describe, expect, it } from "vitest";

import {
  BREATHE_IN_MS,
  BREATH_MS,
  POINT_LIFE_MS,
  addPoint,
  breathAt,
  lightColorAt,
  noteFor,
  penAt,
  type LightPoint,
} from "@/lib/unwind";

function point(bornAt: number): LightPoint {
  return { stroke: 0, radius: 0.5, angle: 0, bornAt };
}

describe("breathAt", () => {
  it("fills for four seconds, then empties for six", () => {
    expect(breathAt(0)).toEqual({ phase: "in", fullness: 0 });
    expect(breathAt(BREATHE_IN_MS / 2).fullness).toBeCloseTo(0.5);
    expect(breathAt(BREATHE_IN_MS)).toEqual({ phase: "out", fullness: 1 });
    expect(breathAt(BREATH_MS - 1).fullness).toBeCloseTo(0);
  });

  it("repeats every breath", () => {
    expect(breathAt(BREATH_MS * 3 + 1000)).toEqual(breathAt(1000));
  });

  it("never jumps, so the picture cannot flash", () => {
    for (let time = 0; time < BREATH_MS * 2; time += 16) {
      const change = breathAt(time + 16).fullness - breathAt(time).fullness;
      expect(Math.abs(change)).toBeLessThan(0.01);
    }
  });
});

describe("addPoint", () => {
  it("drops points that have faded", () => {
    const result = addPoint([point(0), point(5000)], point(POINT_LIFE_MS));
    expect(result.map((item) => item.bornAt)).toEqual([5000, POINT_LIFE_MS]);
  });

  it("keeps only the newest points up to the limit", () => {
    const result = addPoint([point(1), point(2), point(3)], point(4), 2);
    expect(result.map((item) => item.bornAt)).toEqual([3, 4]);
  });
});

describe("penAt", () => {
  it("stays clear of the centre and near the screen", () => {
    for (let time = 0; time < 60_000; time += 250) {
      for (const pen of [0, 1] as const) {
        const { radius } = penAt(time, pen);
        expect(radius).toBeGreaterThan(0.4);
        expect(radius).toBeLessThan(1.3);
      }
    }
  });
});

describe("colours and notes", () => {
  it("blends from one light to the next and loops", () => {
    expect(lightColorAt(0)).toBe("rgb(143 224 207)");
    expect(lightColorAt(5000)).toBe("rgb(180 204 255)");
    expect(lightColorAt(35_000)).toBe(lightColorAt(0));
  });

  it("plays higher notes further out and copes with any distance", () => {
    expect(noteFor(0)).toBeLessThan(noteFor(0.6));
    expect(noteFor(0.6)).toBeLessThan(noteFor(1.2));
    expect(noteFor(-1)).toBe(noteFor(0));
    expect(noteFor(99)).toBe(noteFor(1.2));
  });
});
