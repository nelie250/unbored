import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSavedActivities } from "@/hooks/useSavedActivities";
import { SAVED_ACTIVITY_IDS_KEY, readSavedActivityIds } from "@/lib/storage";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("useSavedActivities", () => {
  it("starts empty when nothing is saved", () => {
    const { result } = renderHook(() => useSavedActivities());

    expect(result.current.savedIds).toEqual([]);
    expect(result.current.isSaved("a")).toBe(false);
  });

  it("reads already saved ids from localStorage", () => {
    localStorage.setItem(SAVED_ACTIVITY_IDS_KEY, '["a","b"]');

    const { result } = renderHook(() => useSavedActivities());

    expect(result.current.savedIds).toEqual(["a", "b"]);
    expect(result.current.isSaved("a")).toBe(true);
    expect(result.current.isSaved("c")).toBe(false);
  });

  it("saves an id and writes it to localStorage", () => {
    const { result } = renderHook(() => useSavedActivities());

    act(() => {
      result.current.toggleSaved("a");
    });

    expect(result.current.savedIds).toEqual(["a"]);
    expect(result.current.isSaved("a")).toBe(true);
    expect(readSavedActivityIds()).toEqual(["a"]);
  });

  it("unsaves an id that was already saved", () => {
    localStorage.setItem(SAVED_ACTIVITY_IDS_KEY, '["a","b"]');
    const { result } = renderHook(() => useSavedActivities());

    act(() => {
      result.current.toggleSaved("a");
    });

    expect(result.current.savedIds).toEqual(["b"]);
    expect(result.current.isSaved("a")).toBe(false);
    expect(readSavedActivityIds()).toEqual(["b"]);
  });

  it("persists saved ids across unmount and remount", () => {
    const first = renderHook(() => useSavedActivities());

    act(() => {
      first.result.current.toggleSaved("a");
    });
    first.unmount();

    const second = renderHook(() => useSavedActivities());

    expect(second.result.current.savedIds).toEqual(["a"]);
    expect(second.result.current.isSaved("a")).toBe(true);
  });

  it("keeps separate hook instances in sync", () => {
    const one = renderHook(() => useSavedActivities());
    const two = renderHook(() => useSavedActivities());

    act(() => {
      one.result.current.toggleSaved("a");
    });

    expect(two.result.current.isSaved("a")).toBe(true);
  });

  it("picks up changes made in another tab", () => {
    const { result } = renderHook(() => useSavedActivities());

    act(() => {
      localStorage.setItem(SAVED_ACTIVITY_IDS_KEY, '["a"]');
      window.dispatchEvent(
        new StorageEvent("storage", { key: SAVED_ACTIVITY_IDS_KEY }),
      );
    });

    expect(result.current.savedIds).toEqual(["a"]);
    expect(result.current.isSaved("a")).toBe(true);
  });

  it("ignores storage events for other keys", () => {
    localStorage.setItem(SAVED_ACTIVITY_IDS_KEY, '["a"]');
    const { result } = renderHook(() => useSavedActivities());

    act(() => {
      localStorage.setItem(SAVED_ACTIVITY_IDS_KEY, '["a","b"]');
      window.dispatchEvent(
        new StorageEvent("storage", { key: "unbored:other" }),
      );
    });

    expect(result.current.savedIds).toEqual(["a"]);
  });

  it("does not throw and stays unsaved when localStorage throws", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    const { result } = renderHook(() => useSavedActivities());

    act(() => {
      result.current.toggleSaved("a");
    });

    expect(result.current.savedIds).toEqual([]);
    expect(result.current.isSaved("a")).toBe(false);
  });

  it("removes a saved id without touching the others", () => {
    localStorage.setItem(SAVED_ACTIVITY_IDS_KEY, '["a","b","c"]');
    const { result } = renderHook(() => useSavedActivities());

    act(() => {
      result.current.removeSaved("b");
    });

    expect(result.current.savedIds).toEqual(["a", "c"]);
    expect(result.current.isSaved("b")).toBe(false);
    expect(readSavedActivityIds()).toEqual(["a", "c"]);
  });

  it("does not write when removing an id that was not saved", () => {
    localStorage.setItem(SAVED_ACTIVITY_IDS_KEY, '["a"]');
    const { result } = renderHook(() => useSavedActivities());
    const setItem = vi.spyOn(Storage.prototype, "setItem");

    act(() => {
      result.current.removeSaved("missing");
    });

    expect(setItem).not.toHaveBeenCalled();
    expect(result.current.savedIds).toEqual(["a"]);
  });

  it("prunes unknown saved ids and keeps the remaining order", () => {
    localStorage.setItem(
      SAVED_ACTIVITY_IDS_KEY,
      '["a","gone","b","also-gone"]',
    );
    const { result } = renderHook(() => useSavedActivities());

    act(() => {
      result.current.pruneSaved(new Set(["a", "b"]));
    });

    expect(result.current.savedIds).toEqual(["a", "b"]);
    expect(readSavedActivityIds()).toEqual(["a", "b"]);
  });

  it("does not write when there is nothing to prune", () => {
    localStorage.setItem(SAVED_ACTIVITY_IDS_KEY, '["a","b"]');
    const { result } = renderHook(() => useSavedActivities());
    const setItem = vi.spyOn(Storage.prototype, "setItem");

    act(() => {
      result.current.pruneSaved(new Set(["a", "b"]));
    });

    expect(setItem).not.toHaveBeenCalled();
  });
});
