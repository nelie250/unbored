import { describe, expect, it } from "vitest";

import { tipBeforeAccepting } from "@/lib/tips";

describe("tipBeforeAccepting", () => {
  const tip = "Take care.";

  it("shows tips for outside activities", () => {
    expect(tipBeforeAccepting({ place: "outside", tip })).toBe(tip);
  });

  it("shows safety tips wherever the activity happens", () => {
    expect(tipBeforeAccepting({ place: "home", tip, tipIsSafety: true })).toBe(
      tip,
    );
  });

  it("keeps other tips for later", () => {
    expect(tipBeforeAccepting({ place: "home", tip })).toBeUndefined();
    expect(tipBeforeAccepting({ place: "anywhere", tip })).toBeUndefined();
  });

  it("returns nothing when there is no tip", () => {
    expect(tipBeforeAccepting({ place: "outside" })).toBeUndefined();
  });
});
