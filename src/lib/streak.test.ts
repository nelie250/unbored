import { describe, expect, it } from "vitest";

import { calculateStreak, formatStreakMessage } from "@/lib/streak";
import type { HistoryEntry } from "@/types/history";

const TODAY = new Date(2026, 11, 18, 12, 0, 0);

function at(day: number, hour = 12, minute = 0): Date {
  return new Date(2026, 11, day, hour, minute, 0);
}

function entryAt(date: Date, id = String(date.getTime())): HistoryEntry {
  return {
    id,
    activityId: "activity",
    completedAt: date.toISOString(),
    minutesSpent: 5,
    finishedEarly: false,
  };
}

describe("calculateStreak", () => {
  it("returns zeros when there is no history", () => {
    expect(calculateStreak([], TODAY)).toEqual({
      current: 0,
      longest: 0,
      doneToday: 0,
    });
  });

  it("counts several completions on one day once for the streak", () => {
    const entries = [
      entryAt(at(18, 9)),
      entryAt(at(18, 14)),
      entryAt(at(18, 23, 30)),
    ];

    expect(calculateStreak(entries, TODAY)).toEqual({
      current: 1,
      longest: 1,
      doneToday: 3,
    });
  });

  it("keeps a streak alive when the last completion was yesterday", () => {
    const entries = [entryAt(at(16), "first"), entryAt(at(17), "second")];

    expect(calculateStreak(entries, TODAY)).toEqual({
      current: 2,
      longest: 2,
      doneToday: 0,
    });
  });

  it("counts consecutive days ending today", () => {
    const entries = [
      entryAt(at(15), "a"),
      entryAt(at(16), "b"),
      entryAt(at(17), "c"),
      entryAt(at(18), "d"),
    ];

    expect(calculateStreak(entries, TODAY)).toEqual({
      current: 4,
      longest: 4,
      doneToday: 1,
    });
  });

  it("resets the current streak to 0 after a missed day", () => {
    const entries = [entryAt(at(15), "a"), entryAt(at(16), "b")];

    expect(calculateStreak(entries, TODAY)).toEqual({
      current: 0,
      longest: 2,
      doneToday: 0,
    });
  });

  it("starts a new streak after a gap but remembers the longest", () => {
    const entries = [
      entryAt(at(1), "a"),
      entryAt(at(2), "b"),
      entryAt(at(3), "c"),
      entryAt(at(4), "d"),
      entryAt(at(16), "e"),
      entryAt(at(17), "f"),
      entryAt(at(18), "g"),
    ];

    expect(calculateStreak(entries, TODAY)).toEqual({
      current: 3,
      longest: 4,
      doneToday: 1,
    });
  });

  it("breaks the run on any missed day within the recent stretch", () => {
    const entries = [
      entryAt(at(12), "a"),
      entryAt(at(13), "b"),
      entryAt(at(15), "c"),
      entryAt(at(16), "d"),
      entryAt(at(18), "e"),
    ];

    expect(calculateStreak(entries, TODAY)).toEqual({
      current: 1,
      longest: 2,
      doneToday: 1,
    });
  });

  it("uses local calendar days around midnight, not UTC dates", () => {
    const lateYesterday = new Date(2026, 11, 17, 23, 59, 0);
    const earlyToday = new Date(2026, 11, 18, 0, 1, 0);
    const lateToday = new Date(2026, 11, 18, 23, 59, 0);
    const entries = [
      entryAt(lateYesterday, "late-yesterday"),
      entryAt(earlyToday, "early-today"),
      entryAt(lateToday, "late-today"),
    ];

    expect(calculateStreak(entries, new Date(2026, 11, 18, 12, 0, 0))).toEqual({
      current: 2,
      longest: 2,
      doneToday: 2,
    });

    // Just after midnight is already the next local day, so only today counts.
    expect(
      calculateStreak(entries.slice(1), new Date(2026, 11, 18, 12, 0, 0)),
    ).toEqual({
      current: 1,
      longest: 1,
      doneToday: 2,
    });
  });

  it("handles streaks across a month and year boundary", () => {
    const entries = [
      entryAt(new Date(2025, 11, 30, 20, 0, 0), "a"),
      entryAt(new Date(2025, 11, 31, 23, 30, 0), "b"),
      entryAt(new Date(2026, 0, 1, 0, 30, 0), "c"),
    ];

    expect(calculateStreak(entries, new Date(2026, 0, 1, 12, 0, 0))).toEqual({
      current: 3,
      longest: 3,
      doneToday: 1,
    });
  });

  it("ignores entries with invalid timestamps", () => {
    const entries = [
      entryAt(at(18), "good"),
      { ...entryAt(at(18), "bad"), completedAt: "not-a-date" },
    ];

    expect(calculateStreak(entries, TODAY)).toEqual({
      current: 1,
      longest: 1,
      doneToday: 1,
    });
  });

  it("defaults today to the current date", () => {
    const today = new Date();
    const entries = [entryAt(today, "now")];

    expect(calculateStreak(entries).current).toBe(1);
    expect(calculateStreak(entries).doneToday).toBe(1);
  });
});

describe("formatStreakMessage", () => {
  it("celebrates a new streak differently from a longer one", () => {
    expect(formatStreakMessage(1)).toBe("Nice! Your streak has started.");
    expect(formatStreakMessage(2)).toBe("Nice! That's 2\u00a0days in a row.");
    expect(formatStreakMessage(4)).toBe("Nice! That's 4\u00a0days in a row.");
  });
});
