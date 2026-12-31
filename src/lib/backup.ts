import { dayNumberFromKey, toLocalDayKey } from "@/lib/calendar";
import { sanitizeDailyRecords } from "@/lib/daily";
import { sanitizeCurrentGames } from "@/lib/games/current-games";
import {
  isRecord,
  sanitizeGamePlay,
  sanitizeGameRecords,
  sanitizeLastLevels,
} from "@/lib/games/records";
import {
  formatHistoryDate,
  isValidHistoryEntry,
  sanitizeHistory,
} from "@/lib/history";
import { sanitizeSettings } from "@/lib/settings";
import { calculateStreak } from "@/lib/streak";
import { together } from "@/lib/text";
import type { DailyRecords } from "@/types/daily";
import type { GameRecords } from "@/types/games";
import type { HistoryEntry } from "@/types/history";
import type { Settings } from "@/types/settings";

/**
 * Goes up only when older backups need to be converted. New sections and fields
 * do not: a backup without them gets their defaults.
 */
export const BACKUP_VERSION = 1;

/** Far more than years of use need, and small enough to read at once. */
export const MAX_BACKUP_BYTES = 2_000_000;

/** Everything Unbored keeps on the device. */
export interface BackupData {
  history: HistoryEntry[];
  saved: string[];
  games: GameRecords;
  gameLevels: Record<string, string>;
  pixelPictures: string[];
  favouriteGames: string[];
  daily: DailyRecords;
  currentGames: Record<string, unknown>;
  /** Null when the backup is older than the settings: keep the device's. */
  settings: Settings | null;
}

export interface Backup {
  exportedAt: Date;
  data: BackupData;
}

export type BackupProblem =
  "empty" | "too-large" | "not-a-backup" | "newer" | "damaged";

export const BACKUP_PROBLEMS: Record<BackupProblem, string> = {
  empty: "This file is empty. Nothing was changed.",
  "too-large":
    "This file is too large to be an Unbored backup. Nothing was changed.",
  "not-a-backup": "This is not an Unbored backup. Nothing was changed.",
  newer:
    "This backup comes from a newer version of Unbored. Reload the app and try again. Nothing was changed.",
  damaged:
    "This backup is damaged, so it cannot be restored. Nothing was changed.",
};

export type BackupResult =
  { ok: true; backup: Backup } | { ok: false; problem: BackupProblem };

/** The text of a backup file. */
export function createBackup(data: BackupData, now: Date): string {
  const file = {
    app: "unbored",
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    data,
  };
  return `${JSON.stringify(file, null, 2)}\n`;
}

/** "unbored-backup-2026-12-31.json", with the user's own date */
export function backupFileName(now: Date): string {
  return `unbored-backup-${toLocalDayKey(now)}.json`;
}

/** Whether nothing in this section would be lost, or it is not there at all. */
type Check = (value: unknown) => boolean;

const isText = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const isTextList: Check = (value) =>
  Array.isArray(value) && value.every(isText);

const isGamePlay: Check = (play) => sanitizeGamePlay(play) !== null;

function countResults(games: Record<string, unknown>): number {
  return Object.values(games)
    .filter(isRecord)
    .reduce((count, levels) => count + Object.keys(levels).length, 0);
}

/** The app drops broken parts of its own data, but a backup must be whole. */
const REQUIRED: Record<string, Check> = {
  history: (value) =>
    Array.isArray(value) &&
    value.every(
      (entry) =>
        isValidHistoryEntry(entry) &&
        (entry.play === undefined || isGamePlay(entry.play)),
    ),
  saved: isTextList,
};

/** These came later, so an older backup may not have them. */
const OPTIONAL: Record<string, Check> = {
  games: (value) =>
    isRecord(value) &&
    Object.values(value).every(isRecord) &&
    countResults(value) === countResults({ ...sanitizeGameRecords(value) }),
  gameLevels: isRecord,
  pixelPictures: isTextList,
  favouriteGames: isTextList,
  daily: (value) =>
    isRecord(value) &&
    isRecord(value.completed) &&
    Object.entries(value.completed).every(
      ([dayKey, play]) =>
        dayNumberFromKey(dayKey) !== null &&
        (play === null || isGamePlay(play)),
    ),
  // One that cannot be gone on with is left out, as after a reload.
  currentGames: isRecord,
  settings: isRecord,
};

const isWhole = (data: Record<string, unknown>) =>
  Object.entries(REQUIRED).every(([name, check]) => check(data[name])) &&
  Object.entries(OPTIONAL).every(
    ([name, check]) => data[name] === undefined || check(data[name]),
  );

/** Every section as the app would read it, with defaults for missing ones. */
export function sanitizeBackupData(data: Record<string, unknown>): BackupData {
  const list = (value: unknown) =>
    Array.isArray(value) ? [...new Set(value.filter(isText))] : [];
  return {
    history: sanitizeHistory(data.history),
    saved: list(data.saved),
    games: sanitizeGameRecords(data.games),
    gameLevels: sanitizeLastLevels(data.gameLevels),
    pixelPictures: list(data.pixelPictures),
    favouriteGames: list(data.favouriteGames),
    daily: sanitizeDailyRecords(data.daily),
    currentGames: sanitizeCurrentGames(data.currentGames),
    settings:
      data.settings === undefined ? null : sanitizeSettings(data.settings),
  };
}

/** Reads a chosen file. It never changes anything by itself. */
export function parseBackup(text: string): BackupResult {
  const fail = (problem: BackupProblem): BackupResult => ({
    ok: false,
    problem,
  });
  if (text.length > MAX_BACKUP_BYTES) {
    return fail("too-large");
  }
  // Some editors put an invisible mark at the start; trim takes it off.
  const json = text.trim();
  if (json === "") {
    return fail("empty");
  }
  let file: unknown;
  try {
    file = JSON.parse(json);
  } catch {
    // A file that was cut off still starts like one of ours.
    return fail(
      /^\{\s*"app":\s*"unbored"/.test(json) ? "damaged" : "not-a-backup",
    );
  }
  if (!isRecord(file) || file.app !== "unbored") {
    return fail("not-a-backup");
  }
  const { version, exportedAt, data } = file;
  if (!Number.isInteger(version) || Number(version) < 1) {
    return fail("damaged");
  }
  if (Number(version) > BACKUP_VERSION) {
    return fail("newer");
  }
  const date = new Date(typeof exportedAt === "string" ? exportedAt : NaN);
  if (Number.isNaN(date.getTime()) || !isRecord(data) || !isWhole(data)) {
    return fail("damaged");
  }
  return {
    ok: true,
    backup: { exportedAt: date, data: sanitizeBackupData(data) },
  };
}

/** "142 history entries, 6 saved, streak 4 days" */
export function summariseBackup(data: BackupData, today: Date): string {
  const entries = data.history.length;
  const days = calculateStreak(data.history, today).current;
  return [
    together(entries, "history", entries === 1 ? "entry" : "entries"),
    together(data.saved.length, "saved"),
    `streak ${together(days, days === 1 ? "day" : "days")}`,
  ].join(", ");
}

/** What to ask before a backup replaces everything. */
export function describeRestore(backup: Backup, today: Date): string {
  const date = formatHistoryDate(toLocalDayKey(backup.exportedAt));
  return `Backup from ${date}: ${summariseBackup(backup.data, today)}. It replaces everything Unbored has on this device now.`;
}
