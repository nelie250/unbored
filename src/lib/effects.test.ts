import { describe, expect, it } from "vitest";

import {
  MAX_RIPPLES,
  RIPPLE_COLORS,
  addRipple,
  rippleColorFor,
} from "@/lib/effects";

describe("ambient ripple helpers", () => {
  it("cycles through every glow colour in order", () => {
    expect(rippleColorFor(0)).toBe(RIPPLE_COLORS[0]);
    expect(rippleColorFor(1)).toBe(RIPPLE_COLORS[1]);
    expect(rippleColorFor(RIPPLE_COLORS.length)).toBe(RIPPLE_COLORS[0]);
    expect(rippleColorFor(RIPPLE_COLORS.length + 2)).toBe(RIPPLE_COLORS[2]);
  });

  it("caps the number of ripples that can exist at once", () => {
    let ripples: ReturnType<typeof addRipple> = [];
    for (let index = 0; index < MAX_RIPPLES + 3; index += 1) {
      ripples = addRipple(ripples, {
        id: index,
        x: index,
        y: index,
        color: rippleColorFor(index),
      });
    }

    expect(ripples).toHaveLength(MAX_RIPPLES);
    expect(ripples.map((ripple) => ripple.id)).toEqual([3, 4, 5, 6]);
  });

  it("supports a custom limit", () => {
    const first = addRipple([], { id: 0, x: 0, y: 0, color: "c" }, 2);
    const second = addRipple(first, { id: 1, x: 1, y: 1, color: "c" }, 2);
    const third = addRipple(second, { id: 2, x: 2, y: 2, color: "c" }, 2);

    expect(third.map((ripple) => ripple.id)).toEqual([1, 2]);
  });
});
