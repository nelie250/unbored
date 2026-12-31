import {
  dayNumberFromIso,
  dayNumberFromKey,
  localDayNumber,
} from "@/lib/calendar";
import { together } from "@/lib/text";
import type { HistoryEntry } from "@/types/history";

export interface StreakSummary {
  /**
   * Consecutive active days ending today or yesterday.
   * Today without a completion yet keeps yesterday's streak alive; a missed
   * full day resets this to 0.
   */
  current: number;
  /** Longest run of consecutive active days ever recorded. */
  longest: number;
  /** Number of completions on today's local calendar day. */
  doneToday: number;
}

/**
 * Calculates the daily streak from history entries.
 *
 * Days are the user's local calendar days, derived from each entry's
 * `completedAt`. Several completions on one day count once toward the streak
 * (but all count toward `doneToday`). Pass `today` in so the result is
 * deterministic in tests and does not depend on the clock.
 */
export function calculateStreak(
  entries: readonly Pick<HistoryEntry, "completedAt">[],
  today: Date = new Date(),
): StreakSummary {
  return streakFromDays(completedDays(entries), localDayNumber(today));
}

/** The same for a day key such as "2026-12-31". */
export function calculateStreakOn(
  entries: readonly Pick<HistoryEntry, "completedAt">[],
  todayKey: string,
): StreakSummary {
  return streakFromDays(
    completedDays(entries),
    dayNumberFromKey(todayKey) ?? 0,
  );
}

function completedDays(
  entries: readonly Pick<HistoryEntry, "completedAt">[],
): number[] {
  return entries
    .map((entry) => dayNumberFromIso(entry.completedAt))
    .filter((day) => day !== null);
}

/** The same for day numbers, one for each completion, in any order. */
export function streakFromDays(
  days: readonly number[],
  todayNumber: number,
): StreakSummary {
  const completionsByDay = new Map<number, number>();

  for (const dayNumber of days) {
    completionsByDay.set(dayNumber, (completionsByDay.get(dayNumber) ?? 0) + 1);
  }

  const doneToday = completionsByDay.get(todayNumber) ?? 0;
  const activeDays = [...completionsByDay.keys()].sort((a, b) => a - b);

  let longest = 0;
  let run = 0;
  let previousDay: number | null = null;
  for (const dayNumber of activeDays) {
    if (previousDay !== null && dayNumber === previousDay + 1) {
      run += 1;
    } else {
      run = 1;
    }
    longest = Math.max(longest, run);
    previousDay = dayNumber;
  }

  const active = new Set(activeDays);
  let cursor: number | null = null;
  if (active.has(todayNumber)) {
    cursor = todayNumber;
  } else if (active.has(todayNumber - 1)) {
    cursor = todayNumber - 1;
  }

  let current = 0;
  while (cursor !== null && active.has(cursor)) {
    current += 1;
    cursor -= 1;
  }

  return { current, longest, doneToday };
}

/** Celebration shown after a completion that extends the streak. */
export function formatStreakMessage(days: number): string {
  if (days === 1) {
    return "Nice! Your streak has started.";
  }
  return `Nice! That's ${together(days, "days")} in a row.`;
}
