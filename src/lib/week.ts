import {
  dayKeyFromNumber,
  dayNumberFromIso,
  dayNumberFromKey,
  weekdayName,
  weekdayOf,
} from "@/lib/calendar";
import type { HistoryEntry } from "@/types/history";

export interface WeekDay {
  /** "2026-12-31" */
  dayKey: string;
  /** "Thursday" */
  name: string;
  /** Something was finished on this day. */
  done: boolean;
  when: "past" | "today" | "future";
}

/** Days since Monday, counted from it. */
const WEEK = [0, 1, 2, 3, 4, 5, 6] as const;

/** This week from Monday to Sunday, by the user's own calendar. */
export function weekOf(
  entries: readonly Pick<HistoryEntry, "completedAt">[],
  todayKey: string,
): WeekDay[] {
  const today = dayNumberFromKey(todayKey) ?? 0;
  const monday = today - ((weekdayOf(today) + 6) % 7);
  const doneDays = new Set(
    entries.map((entry) => dayNumberFromIso(entry.completedAt)),
  );
  return WEEK.map((sinceMonday) => {
    const day = monday + sinceMonday;
    return {
      dayKey: dayKeyFromNumber(day),
      name: weekdayName(day),
      done: doneDays.has(day),
      when: day === today ? "today" : day < today ? "past" : "future",
    };
  });
}
