import { describe, expect, it } from "vitest";

import {
  pruneSavedIds,
  removeSavedId,
  savedIdsNewestFirst,
  toggleSavedId,
} from "@/lib/saved";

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

describe("removeSavedId", () => {
  it("removes the id and leaves the rest in order", () => {
    expect(removeSavedId(["a", "b", "c"], "b")).toEqual(["a", "c"]);
  });

  it("is harmless when the id is not saved and does not change the input", () => {
    const before = ["a", "b"];
    expect(removeSavedId(before, "z")).toEqual(["a", "b"]);
    expect(before).toEqual(["a", "b"]);
  });
});

describe("pruneSavedIds", () => {
  it("keeps only ids that still exist in the activity data", () => {
    const valid = new Set(["a", "c"]);

    expect(pruneSavedIds(["a", "old", "c", "gone"], valid)).toEqual(["a", "c"]);
  });

  it("never changes the input list", () => {
    const before = ["a", "old"];
    pruneSavedIds(before, new Set(["a"]));
    expect(before).toEqual(["a", "old"]);
  });
});

describe("savedIdsNewestFirst", () => {
  it("reverses the stored oldest-first order without changing the input", () => {
    const before = ["first", "second", "third"];

    expect(savedIdsNewestFirst(before)).toEqual(["third", "second", "first"]);
    expect(before).toEqual(["first", "second", "third"]);
  });
});
