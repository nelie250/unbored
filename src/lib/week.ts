import {
  dayKeyFromNumber,
  dayNumberFromIso,
  dayNumberFromKey,
  weekdayName,
} from "@/lib/calendar";
import type { HistoryEntry } from "@/types/history";

export interface WeekDay {
  /** "2026-12-31" */
  dayKey: string;
  /** "Thursday" */
  name: string;
  /** Something was finished on this day. */
  done: boolean;
  isToday: boolean;
}

const DAYS = [6, 5, 4, 3, 2, 1, 0] as const;

/** The last 7 days with today at the end, by the user's own calendar. */
export function lastSevenDays(
  entries: readonly Pick<HistoryEntry, "completedAt">[],
  todayKey: string,
): WeekDay[] {
  const today = dayNumberFromKey(todayKey) ?? 0;
  const doneDays = new Set(
    entries.map((entry) => dayNumberFromIso(entry.completedAt)),
  );
  return DAYS.map((daysAgo) => {
    const day = today - daysAgo;
    return {
      dayKey: dayKeyFromNumber(day),
      name: weekdayName(day),
      done: doneDays.has(day),
      isToday: daysAgo === 0,
    };
  });
}
