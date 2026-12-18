import { describe, expect, it } from "vitest";

import { toggleSavedId } from "@/lib/saved";

describe("toggleSavedId", () => {
  it("adds an id that is not saved yet at the end", () => {
    expect(toggleSavedId(["a", "b"], "c")).toEqual(["a", "b", "c"]);
    expect(toggleSavedId([], "a")).toEqual(["a"]);
  });

  it("removes an id that is already saved", () => {
    expect(toggleSavedId(["a", "b", "c"], "b")).toEqual(["a", "c"]);
  });

  it("does not duplicate an id that is saved already", () => {
    expect(toggleSavedId(["a", "b"], "a")).toEqual(["b"]);
    expect(toggleSavedId(["a", "b"], "b")).toEqual(["a"]);
  });

  it("can save again after unsaving", () => {
    const saved = toggleSavedId(["a"], "b");
    const unsaved = toggleSavedId(saved, "b");
    expect(unsaved).toEqual(["a"]);
    expect(toggleSavedId(unsaved, "b")).toEqual(["a", "b"]);
  });

  it("does not change the input list", () => {
    const before = ["a", "b"];
    toggleSavedId(before, "c");
    toggleSavedId(before, "a");
    expect(before).toEqual(["a", "b"]);
  });
});
