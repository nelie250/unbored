import { localDayNumber, toLocalDayKey } from "@/lib/calendar";
import { sanitizeGamePlay } from "@/lib/games/records";
import type { HistoryEntry } from "@/types/history";

/** Oldest entries are dropped once history grows past this size. */
export const MAX_HISTORY_ENTRIES = 500;

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Checks that an unknown value is a complete, valid history entry. The optional
 * `play` is not checked, because `sanitizeHistory` leaves out a broken one.
 */
export function isValidHistoryEntry(
  value: unknown,
): value is Omit<HistoryEntry, "play"> & { play?: unknown } {
  if (!isRecord(value)) {
    return false;
  }
  const { id, activityId, completedAt, minutesSpent, finishedEarly } = value;
  return (
    typeof id === "string" &&
    id.trim().length > 0 &&
    typeof activityId === "string" &&
    activityId.trim().length > 0 &&
    typeof completedAt === "string" &&
    completedAt.trim().length > 0 &&
    Number.isFinite(Date.parse(completedAt)) &&
    typeof minutesSpent === "number" &&
    Number.isFinite(minutesSpent) &&
    minutesSpent >= 0 &&
    typeof finishedEarly === "boolean"
  );
}

/**
 * Validates stored history data and returns clean entries.
 * Entries saved before games were recorded have no `play` and stay as they are.
 * One with a `play` that makes no sense stays without it, so its day still counts.
 * Bad entries are dropped, extra fields are stripped, and only the latest
 * `MAX_HISTORY_ENTRIES` entries are kept.
 */
export function sanitizeHistory(value: unknown): HistoryEntry[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const entries: HistoryEntry[] = [];
  for (const item of value) {
    if (isValidHistoryEntry(item)) {
      const play = sanitizeGamePlay(item.play);
      entries.push({
        id: item.id,
        activityId: item.activityId,
        completedAt: item.completedAt,
        minutesSpent: item.minutesSpent,
        finishedEarly: item.finishedEarly,
        ...(play ? { play } : {}),
      });
    }
  }
  return entries.slice(-MAX_HISTORY_ENTRIES);
}

/** Returns a new list with `entry` appended, capped to the latest entries. */
export function appendHistoryEntry(
  entries: readonly HistoryEntry[],
  entry: HistoryEntry,
): HistoryEntry[] {
  return [...entries, entry].slice(-MAX_HISTORY_ENTRIES);
}

/** Formats a `YYYY-MM-DD` day key as a friendly date, e.g. "18 December 2026". */
export function formatHistoryDate(dayKey: string): string {
  const [year, month, day] = dayKey.split("-").map(Number);
  const monthName = MONTH_NAMES[month - 1];
  if (!monthName || !year || !day) {
    return dayKey;
  }
  return `${day} ${monthName} ${year}`;
}

export interface HistoryDayGroup {
  /** Local calendar day key, e.g. "2026-12-18". */
  dayKey: string;
  /** "Today", "Yesterday", or a friendly date for older days. */
  label: string;
  entries: HistoryEntry[];
}

/**
 * Groups history entries by local calendar day, newest day first and newest
 * completion first within each day.
 */
export function groupHistoryByDay(
  entries: readonly HistoryEntry[],
  today: Date = new Date(),
): HistoryDayGroup[] {
  const todayNumber = localDayNumber(today);
  const groups = new Map<
    string,
    { dayNumber: number; entries: HistoryEntry[] }
  >();

  for (const entry of entries) {
    const date = new Date(entry.completedAt);
    if (Number.isNaN(date.getTime())) {
      continue;
    }
    const dayKey = toLocalDayKey(date);
    const dayNumber = localDayNumber(date);
    const group = groups.get(dayKey);
    if (group) {
      group.entries.push(entry);
    } else {
      groups.set(dayKey, { dayNumber, entries: [entry] });
    }
  }

  const sortedGroups = [...groups.entries()]
    .map(([dayKey, group]) => ({
      dayKey,
      dayNumber: group.dayNumber,
      entries: group.entries.sort(
        (a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt),
      ),
    }))
    .sort((a, b) => b.dayNumber - a.dayNumber);

  return sortedGroups.map(({ dayKey, dayNumber, entries: dayEntries }) => {
    const daysAgo = todayNumber - dayNumber;
    const label =
      daysAgo === 0
        ? "Today"
        : daysAgo === 1
          ? "Yesterday"
          : formatHistoryDate(dayKey);
    return { dayKey, label, entries: dayEntries };
  });
}
