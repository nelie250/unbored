import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  SAVED_ACTIVITY_IDS_KEY,
  readSavedActivityIds,
  readStorageItem,
  readStoredJson,
  writeSavedActivityIds,
  writeStorageItem,
  writeStoredJson,
} from "@/lib/storage";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("saved activity ids storage", () => {
  it("uses a versioned localStorage key", () => {
    expect(SAVED_ACTIVITY_IDS_KEY).toBe("unbored:v1:saved");
  });

  it("returns an empty list when nothing is stored", () => {
    expect(readSavedActivityIds()).toEqual([]);
  });

  it("round-trips saved ids through localStorage", () => {
    expect(writeSavedActivityIds(["a", "b"])).toBe(true);

    expect(localStorage.getItem(SAVED_ACTIVITY_IDS_KEY)).toBe('["a","b"]');
    expect(readSavedActivityIds()).toEqual(["a", "b"]);
  });

  it("writes an empty list when everything is unsaved", () => {
    writeSavedActivityIds(["a"]);
    writeSavedActivityIds([]);

    expect(readSavedActivityIds()).toEqual([]);
  });

  it("treats corrupt or wrongly shaped data as empty", () => {
    for (const raw of [
      "not json",
      "null",
      "42",
      '"a"',
      '{"a":1}',
      "[1, 2, 3]",
    ]) {
      localStorage.setItem(SAVED_ACTIVITY_IDS_KEY, raw);
      expect(readSavedActivityIds()).toEqual([]);
    }
  });

  it("keeps only string entries and drops duplicates", () => {
    localStorage.setItem(
      SAVED_ACTIVITY_IDS_KEY,
      JSON.stringify(["a", 1, null, "b", "a", { id: "c" }, "b"]),
    );

    expect(readSavedActivityIds()).toEqual(["a", "b"]);
  });

  it("does not throw when localStorage.getItem throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    expect(readSavedActivityIds()).toEqual([]);
    expect(readStorageItem(SAVED_ACTIVITY_IDS_KEY)).toBeNull();
    expect(readStoredJson(SAVED_ACTIVITY_IDS_KEY)).toBeNull();
  });

  it("does not throw when localStorage.setItem throws", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });

    expect(writeSavedActivityIds(["a"])).toBe(false);
    expect(writeStorageItem("unbored:v1:test", "value")).toBe(false);
    expect(writeStoredJson("unbored:v1:test", ["a"])).toBe(false);
    expect(() => writeSavedActivityIds(["a"])).not.toThrow();
  });

  it("does not throw when reading window.localStorage throws", () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "localStorage");
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new Error("storage is disabled");
      },
    });

    try {
      expect(readSavedActivityIds()).toEqual([]);
      expect(writeSavedActivityIds(["a"])).toBe(false);
      expect(() => writeSavedActivityIds(["a"])).not.toThrow();
    } finally {
      if (descriptor !== undefined) {
        Object.defineProperty(window, "localStorage", descriptor);
      }
    }
  });

  it("does nothing when there is no window (server rendering)", () => {
    vi.stubGlobal("window", undefined);

    expect(readSavedActivityIds()).toEqual([]);
    expect(readStorageItem(SAVED_ACTIVITY_IDS_KEY)).toBeNull();
    expect(writeSavedActivityIds(["a"])).toBe(false);
    expect(writeStorageItem("unbored:v1:test", "value")).toBe(false);
  });

  it("ignores unrelated localStorage keys", () => {
    localStorage.setItem("unbored:other", '["x"]');

    expect(readSavedActivityIds()).toEqual([]);
  });
});
