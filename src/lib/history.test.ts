import { describe, expect, it } from "vitest";

import {
  MAX_HISTORY_ENTRIES,
  appendHistoryEntry,
  formatHistoryDate,
  groupHistoryByDay,
  sanitizeHistory,
} from "@/lib/history";
import type { HistoryEntry } from "@/types/history";

const TODAY = new Date(2026, 11, 18, 12, 0, 0);

function makeEntry(
  id: string,
  date: Date,
  overrides: Partial<HistoryEntry> = {},
): HistoryEntry {
  return {
    id,
    activityId: "activity",
    completedAt: date.toISOString(),
    minutesSpent: 5,
    finishedEarly: false,
    ...overrides,
  };
}

describe("formatHistoryDate", () => {
  it("formats a day key as a readable local date", () => {
    expect(formatHistoryDate("2026-12-18")).toBe("18 December 2026");
    expect(formatHistoryDate("2026-01-05")).toBe("5 January 2026");
  });

  it("falls back to the input for an unparseable key", () => {
    expect(formatHistoryDate("not-a-day")).toBe("not-a-day");
  });
});

describe("appendHistoryEntry", () => {
  it("appends without changing the input list", () => {
    const entries = [makeEntry("a", TODAY)];
    const next = appendHistoryEntry(entries, makeEntry("b", TODAY));

    expect(entries).toHaveLength(1);
    expect(next.map((entry) => entry.id)).toEqual(["a", "b"]);
  });

  it("caps the list to the latest entries", () => {
    const entries = Array.from({ length: MAX_HISTORY_ENTRIES }, (_, index) =>
      makeEntry(`entry-${index}`, TODAY),
    );

    const next = appendHistoryEntry(entries, makeEntry("newest", TODAY));

    expect(next).toHaveLength(MAX_HISTORY_ENTRIES);
    expect(next[0].id).toBe("entry-1");
    expect(next[next.length - 1].id).toBe("newest");
  });
});

describe("sanitizeHistory", () => {
  // Exactly what the app stored before finished games were recorded.
  const oldEntries = [
    {
      id: "one",
      activityId: "sketch-object-closest",
      completedAt: "2026-12-17T18:00:00.000Z",
      minutesSpent: 12,
      finishedEarly: true,
    },
    {
      id: "two",
      activityId: "fold-paper-airplane",
      completedAt: "2026-12-18T09:00:00.000Z",
      minutesSpent: 5,
      finishedEarly: false,
    },
  ];
  const play = {
    game: "goodnightWindows",
    level: "hard",
    result: { moves: 9, par: 7, hints: 0, timeMs: 61_000 },
  } as const;

  it("leaves entries from before games were recorded exactly as they were", () => {
    const entries = sanitizeHistory(oldEntries);
    expect(entries).toStrictEqual(oldEntries);
    expect(entries[0]).not.toHaveProperty("play");
  });

  it("keeps old entries and finished games side by side", () => {
    const game = { ...oldEntries[1], id: "three", play };
    expect(sanitizeHistory([...oldEntries, game])).toStrictEqual([
      ...oldEntries,
      game,
    ]);
  });

  it("keeps an entry whose game makes no sense, without the game", () => {
    const broken = { ...oldEntries[0], play: { ...play, level: "expert" } };
    expect(sanitizeHistory([broken])).toStrictEqual([oldEntries[0]]);
  });
});

describe("groupHistoryByDay", () => {
  it("groups entries by local day, newest day first and newest entry first", () => {
    const entries = [
      makeEntry("older", new Date(2026, 11, 15, 8, 0, 0)),
      makeEntry("today-morning", new Date(2026, 11, 18, 9, 0, 0)),
      makeEntry("yesterday", new Date(2026, 11, 17, 18, 0, 0)),
      makeEntry("today-afternoon", new Date(2026, 11, 18, 15, 0, 0)),
    ];

    const groups = groupHistoryByDay(entries, TODAY);

    expect(groups.map((group) => group.label)).toEqual([
      "Today",
      "Yesterday",
      "15 December 2026",
    ]);
    expect(groups[0].entries.map((entry) => entry.id)).toEqual([
      "today-afternoon",
      "today-morning",
    ]);
    expect(groups[1].entries.map((entry) => entry.id)).toEqual(["yesterday"]);
    expect(groups[2].entries.map((entry) => entry.id)).toEqual(["older"]);
  });

  it("uses local calendar days around midnight", () => {
    const entries = [
      makeEntry("late-yesterday", new Date(2026, 11, 17, 23, 30, 0)),
      makeEntry("early-today", new Date(2026, 11, 18, 0, 15, 0)),
    ];

    const groups = groupHistoryByDay(entries, TODAY);

    expect(groups.map((group) => group.label)).toEqual(["Today", "Yesterday"]);
  });

  it("ignores invalid completion timestamps", () => {
    const entries = [
      { ...makeEntry("bad", TODAY), completedAt: "nope" },
      makeEntry("good", TODAY),
    ];

    const groups = groupHistoryByDay(entries, TODAY);

    expect(groups).toHaveLength(1);
    expect(groups[0].entries.map((entry) => entry.id)).toEqual(["good"]);
  });
});
