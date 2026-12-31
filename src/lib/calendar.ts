export const DAY_MS = 24 * 60 * 60 * 1000;

export const MONTH_NAMES = [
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

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

/** 1 January 1970, day 0, was a Thursday. */
const WEEKDAY_OF_DAY_ZERO = 4;

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Local calendar day key, e.g. "2026-12-18".
 * Uses the device's local timezone so "today" matches the user's calendar.
 */
export function toLocalDayKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * Whole-day number for a local calendar date.
 * Built from UTC parts so consecutive local days are always exactly 1 apart,
 * even across daylight-saving changes.
 */
export function localDayNumber(date: Date): number {
  return Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS,
  );
}

/**
 * Day number for a day key such as "2026-12-18", or null if there is no such
 * day. Gives the same number as `localDayNumber` on that day.
 */
export function dayNumberFromKey(dayKey: string): number | null {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayKey);
  if (!parts) {
    return null;
  }
  const [year, month, day] = parts.slice(1).map(Number);
  const time = Date.UTC(year, month - 1, day);
  return new Date(time).toISOString().startsWith(dayKey) ? time / DAY_MS : null;
}

/** The other way around: "2026-12-18" for that day's number. */
export function dayKeyFromNumber(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

/** 0 is Sunday, for a day number from any of these functions. */
export function weekdayOf(day: number): number {
  return (((day + WEEKDAY_OF_DAY_ZERO) % 7) + 7) % 7;
}

export function weekdayName(day: number): string {
  return DAY_NAMES[weekdayOf(day)];
}

/** Milliseconds until the next local day starts; always above zero. */
export function msUntilTomorrow(now: Date): number {
  const tomorrow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );
  return Math.max(1, tomorrow.getTime() - now.getTime());
}

/** "31 Dec" for "2026-12-31" */
export function formatShortDay(dayKey: string): string {
  const [, month, day] = dayKey.split("-").map(Number);
  const monthName = MONTH_NAMES[month - 1];
  return monthName && day ? `${day} ${monthName.slice(0, 3)}` : dayKey;
}

/** "Thu 31 Dec" for "2026-12-31" */
export function formatDayWithWeekday(dayKey: string): string {
  const number = dayNumberFromKey(dayKey);
  return number === null
    ? dayKey
    : `${weekdayName(number).slice(0, 3)} ${formatShortDay(dayKey)}`;
}

/** "Thursday, 31 December" for "2026-12-31" */
export function formatLongDay(dayKey: string): string {
  const number = dayNumberFromKey(dayKey);
  if (number === null) {
    return dayKey;
  }
  const [, month, day] = dayKey.split("-").map(Number);
  return `${weekdayName(number)}, ${day} ${MONTH_NAMES[month - 1]}`;
}

/** Local calendar day number for an ISO timestamp, or null if it is invalid. */
export function dayNumberFromIso(iso: string): number | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return localDayNumber(date);
}
