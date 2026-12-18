import { act, renderHook } from "@testing-library/react";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useHistory, type AddHistoryResult } from "@/hooks/useHistory";
import { HISTORY_KEY, readHistory, writeHistory } from "@/lib/storage";
import type { HistoryEntry } from "@/types/history";

const NOW = new Date(2026, 11, 18, 12, 0, 0);
const FIVE_MINUTES = 5;

function entryAt(day: number, hour: number, id: string): HistoryEntry {
  return {
    id,
    activityId: "activity",
    completedAt: new Date(2026, 11, day, hour, 0, 0).toISOString(),
    minutesSpent: FIVE_MINUTES,
    finishedEarly: false,
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("useHistory", () => {
  it("starts empty when there is no history", () => {
    const { result } = renderHook(() => useHistory());

    expect(result.current.entries).toEqual([]);
    expect(result.current.streak).toEqual({
      current: 0,
      longest: 0,
      doneToday: 0,
    });
  });

  it("reads existing history and computes the streak", () => {
    writeHistory([
      entryAt(16, 9, "two-days-ago"),
      entryAt(17, 9, "yesterday"),
      entryAt(18, 9, "today"),
    ]);

    const { result } = renderHook(() => useHistory());

    expect(result.current.entries).toHaveLength(3);
    expect(result.current.streak).toEqual({
      current: 3,
      longest: 3,
      doneToday: 1,
    });
  });

  it("records a completion with a full entry and updates the streak", () => {
    const { result } = renderHook(() => useHistory());
    let added!: AddHistoryResult;

    act(() => {
      added = result.current.addEntry({
        activityId: "sketch-something",
        minutesSpent: FIVE_MINUTES,
        finishedEarly: true,
      });
    });

    expect(added.entry.id).toEqual(expect.any(String));
    expect(added.entry.id.length).toBeGreaterThan(0);
    expect(added.entry).toMatchObject({
      activityId: "sketch-something",
      completedAt: NOW.toISOString(),
      minutesSpent: FIVE_MINUTES,
      finishedEarly: true,
    });
    expect(added.streak).toEqual({ current: 1, longest: 1, doneToday: 1 });
    expect(added.streakIncreased).toBe(true);
    expect(result.current.entries).toEqual([added.entry]);
    expect(result.current.streak).toEqual(added.streak);
    expect(readHistory()).toEqual([added.entry]);
  });

  it("counts another completion today without increasing the streak", () => {
    const { result } = renderHook(() => useHistory());
    let first!: AddHistoryResult;
    let second!: AddHistoryResult;

    act(() => {
      first = result.current.addEntry({
        activityId: "a",
        minutesSpent: FIVE_MINUTES,
        finishedEarly: false,
      });
    });
    act(() => {
      second = result.current.addEntry({
        activityId: "b",
        minutesSpent: FIVE_MINUTES,
        finishedEarly: false,
      });
    });

    expect(second.entry.id).not.toBe(first.entry.id);
    expect(second.streak).toEqual({ current: 1, longest: 1, doneToday: 2 });
    expect(second.streakIncreased).toBe(false);
    expect(result.current.entries).toHaveLength(2);
  });

  it("increases the streak when today follows an active yesterday", () => {
    writeHistory([entryAt(16, 9, "a"), entryAt(17, 9, "b")]);
    const { result } = renderHook(() => useHistory());
    let added!: AddHistoryResult;

    act(() => {
      added = result.current.addEntry({
        activityId: "c",
        minutesSpent: FIVE_MINUTES,
        finishedEarly: false,
      });
    });

    expect(added.streak).toEqual({ current: 3, longest: 3, doneToday: 1 });
    expect(added.streakIncreased).toBe(true);
  });

  it("starts a fresh streak after a missed day", () => {
    writeHistory([entryAt(15, 9, "a"), entryAt(16, 9, "b")]);
    const { result } = renderHook(() => useHistory());
    let added!: AddHistoryResult;

    act(() => {
      added = result.current.addEntry({
        activityId: "c",
        minutesSpent: FIVE_MINUTES,
        finishedEarly: false,
      });
    });

    expect(added.streak).toEqual({ current: 1, longest: 2, doneToday: 1 });
    expect(added.streakIncreased).toBe(true);
  });

  it("accepts an explicit completion time", () => {
    const { result } = renderHook(() => useHistory());
    let added!: AddHistoryResult;
    const yesterday = entryAt(17, 9, "ignored").completedAt;

    act(() => {
      added = result.current.addEntry({
        activityId: "a",
        minutesSpent: 10,
        finishedEarly: false,
        completedAt: yesterday,
      });
    });

    expect(added.entry.completedAt).toBe(yesterday);
    expect(added.streak).toEqual({ current: 1, longest: 1, doneToday: 0 });
  });

  it("clears history from storage and every hook instance", () => {
    writeHistory([entryAt(18, 9, "a")]);
    const one = renderHook(() => useHistory());
    const two = renderHook(() => useHistory());

    act(() => {
      one.result.current.clearHistory();
    });

    expect(one.result.current.entries).toEqual([]);
    expect(two.result.current.entries).toEqual([]);
    expect(one.result.current.streak).toEqual({
      current: 0,
      longest: 0,
      doneToday: 0,
    });
    expect(readHistory()).toEqual([]);
  });

  it("persists history across unmount and remount", () => {
    const first = renderHook(() => useHistory());

    act(() => {
      first.result.current.addEntry({
        activityId: "a",
        minutesSpent: FIVE_MINUTES,
        finishedEarly: false,
      });
    });
    first.unmount();

    const second = renderHook(() => useHistory());

    expect(second.result.current.entries).toHaveLength(1);
    expect(second.result.current.streak.doneToday).toBe(1);
  });

  it("keeps separate hook instances in sync", () => {
    const one = renderHook(() => useHistory());
    const two = renderHook(() => useHistory());

    act(() => {
      one.result.current.addEntry({
        activityId: "a",
        minutesSpent: FIVE_MINUTES,
        finishedEarly: false,
      });
    });

    expect(two.result.current.entries).toHaveLength(1);
    expect(two.result.current.streak.doneToday).toBe(1);
  });

  it("picks up changes made in another tab", () => {
    const { result } = renderHook(() => useHistory());
    const otherTab = entryAt(18, 9, "other-tab");

    act(() => {
      localStorage.setItem(HISTORY_KEY, JSON.stringify([otherTab]));
      window.dispatchEvent(new StorageEvent("storage", { key: HISTORY_KEY }));
    });

    expect(result.current.entries).toEqual([otherTab]);
  });

  it("ignores storage events for other keys", () => {
    const { result } = renderHook(() => useHistory());
    const otherTab = entryAt(18, 9, "other-tab");

    act(() => {
      localStorage.setItem(HISTORY_KEY, JSON.stringify([otherTab]));
      window.dispatchEvent(
        new StorageEvent("storage", { key: "unbored:other" }),
      );
    });

    expect(result.current.entries).toEqual([]);
  });

  it("does not throw and keeps entries empty when localStorage throws", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    const { result } = renderHook(() => useHistory());

    expect(() => {
      act(() => {
        result.current.addEntry({
          activityId: "a",
          minutesSpent: FIVE_MINUTES,
          finishedEarly: false,
        });
      });
    }).not.toThrow();

    expect(result.current.entries).toEqual([]);
  });

  it("keeps at most the latest 500 entries when adding", () => {
    const seeded = Array.from({ length: 500 }, (_, index) => ({
      ...entryAt(18, 9, `seeded-${index}`),
      completedAt: new Date(NOW.getTime() - (500 - index) * 1000).toISOString(),
    }));
    writeHistory(seeded);
    const { result } = renderHook(() => useHistory());
    let added!: AddHistoryResult;

    act(() => {
      added = result.current.addEntry({
        activityId: "newest",
        minutesSpent: FIVE_MINUTES,
        finishedEarly: false,
      });
    });

    expect(result.current.entries).toHaveLength(500);
    expect(result.current.entries[0].id).toBe("seeded-1");
    expect(result.current.entries[499].id).toBe(added.entry.id);
    expect(readHistory()).toEqual(result.current.entries);
  });

  it("renders empty on the server even when history is stored", () => {
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify([entryAt(18, 9, "stored")]),
    );

    function Probe() {
      const { entries, streak } = useHistory();
      return createElement("p", null, `${entries.length}:${streak.current}`);
    }

    expect(renderToString(createElement(Probe))).toContain("0:0");
  });
});
