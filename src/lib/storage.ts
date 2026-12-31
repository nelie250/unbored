import { sanitizeBackupData, type BackupData } from "@/lib/backup";
import { sanitizeDailyRecords } from "@/lib/daily";
import {
  currentGameIn,
  withCurrentGame,
  gamesInProgress,
  type CurrentGame,
  type GameInProgress,
} from "@/lib/games/current-games";
import {
  lastLevelIn,
  sanitizeGameRecords,
  withLastLevel,
} from "@/lib/games/records";
import { sanitizeHistory } from "@/lib/history";
import { sanitizeSettings } from "@/lib/settings";
import type { DailyPuzzle, DailyRecords } from "@/types/daily";
import type { GameKey, GameLevel, GameRecords } from "@/types/games";
import type { HistoryEntry } from "@/types/history";
import type { Settings } from "@/types/settings";

/**
 * The only module that touches localStorage.
 *
 * Every access is wrapped in try/catch (private mode, full storage or blocked
 * storage must never break the app) and checks for `window` so it is safe
 * during server rendering.
 */

/** Versioned key for saved activity ids. Bump the version if the shape changes. */
export const SAVED_ACTIVITY_IDS_KEY = "unbored:v1:saved";

/** Versioned key for completed activity history. Bump the version if the shape changes. */
export const HISTORY_KEY = "unbored:v1:history";

/** Versioned key for best game results. New games and fields only need defaults. */
export const GAMES_KEY = "unbored:v1:games";

/** Versioned key for the level each game was last played at. */
export const GAME_LEVELS_KEY = "unbored:v1:game-levels";

/** Versioned key for games that are not finished. New fields only need defaults. */
export const CURRENT_GAMES_KEY = "unbored:v1:current-games";

/** Versioned key for the Pixel Picture puzzles that have been shown. */
export const PIXEL_PICTURES_KEY = "unbored:v1:pixel-pictures";

/** Versioned key for finished daily puzzles. New fields only need defaults. */
export const DAILY_KEY = "unbored:v1:daily";

/** Versioned key for the page ids of favourite games. */
export const FAVOURITE_GAMES_KEY = "unbored:v1:favourite-games";

/** Versioned key for the settings. New fields only need defaults. */
export const SETTINGS_KEY = "unbored:v1:settings";

function getStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Reads a raw string from localStorage, or null if missing or unavailable. */
export function readStorageItem(key: string): string | null {
  const storage = getStorage();
  if (storage === null) {
    return null;
  }
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Writes a raw string to localStorage.
 * Returns false when storage is unavailable or the write fails.
 */
export function writeStorageItem(key: string, value: string): boolean {
  const storage = getStorage();
  if (storage === null) {
    return false;
  }
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** Removes an item. Returns false when that fails. */
export function removeStorageItem(key: string): boolean {
  try {
    getStorage()?.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

/** What every key of the app starts with, whatever its version. */
const APP_PREFIX = "unbored:";

/**
 * Deletes everything Unbored keeps on this device, or returns false. As after
 * `replaceAllData`, open the page afresh.
 */
export function deleteAllData(): boolean {
  try {
    const storage = getStorage();
    if (storage === null) {
      return false;
    }
    const keys = Array.from({ length: storage.length }, (_, index) =>
      storage.key(index),
    );
    for (const key of keys) {
      if (key?.startsWith(APP_PREFIX)) {
        storage.removeItem(key);
      }
    }
    return true;
  } catch {
    return false;
  }
}

/** Reads and parses a JSON value, or null if missing, invalid or unavailable. */
export function readStoredJson<T>(key: string): T | null {
  const raw = readStorageItem(key);
  if (raw === null) {
    return null;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/**
 * Serialises a value to JSON and stores it.
 * Returns false when storage is unavailable, serialising fails or the write fails.
 */
export function writeStoredJson(key: string, value: unknown): boolean {
  try {
    return writeStorageItem(key, JSON.stringify(value));
  } catch {
    return false;
  }
}

/** Anything other than a list of strings is treated as empty; duplicates are dropped. */
function readStoredIds(key: string): string[] {
  const value = readStoredJson<unknown>(key);
  if (!Array.isArray(value)) {
    return [];
  }
  const ids: string[] = [];
  for (const item of value) {
    if (typeof item === "string" && !ids.includes(item)) {
      ids.push(item);
    }
  }
  return ids;
}

/** Reads saved activity ids from localStorage. */
export function readSavedActivityIds(): string[] {
  return readStoredIds(SAVED_ACTIVITY_IDS_KEY);
}

/** Saves the given activity ids to localStorage. */
export function writeSavedActivityIds(ids: readonly string[]): boolean {
  return writeStoredJson(SAVED_ACTIVITY_IDS_KEY, ids);
}

/**
 * Reads completed activity history from localStorage.
 * Corrupt data, non-arrays and invalid entries are dropped; only the latest
 * 500 valid entries are returned.
 */
export function readHistory(): HistoryEntry[] {
  const value = readStoredJson<unknown>(HISTORY_KEY);
  return sanitizeHistory(value);
}

/**
 * Saves history entries to localStorage, validating them and keeping only the
 * latest 500. Returns false when storage is unavailable or the write fails.
 */
export function writeHistory(entries: readonly HistoryEntry[]): boolean {
  return writeStoredJson(HISTORY_KEY, sanitizeHistory(entries));
}

/** Reads the level a game was last played at, or its easiest. */
export function readLastLevel<Key extends GameKey>(game: Key): GameLevel<Key> {
  return lastLevelIn(readStoredJson<unknown>(GAME_LEVELS_KEY), game);
}

/** Remembers the level a game is played at. Returns false when that fails. */
export function writeLastLevel<Key extends GameKey>(
  game: Key,
  level: GameLevel<Key>,
): boolean {
  const saved = readStoredJson<unknown>(GAME_LEVELS_KEY);
  return writeStoredJson(GAME_LEVELS_KEY, withLastLevel(saved, game, level));
}

/**
 * Reads the game to go on with, or null. With `daily` it is that day's puzzle;
 * another day's is left out. Data that is not a game in progress is ignored.
 */
export function readCurrentGame<Key extends GameKey>(
  game: Key,
  daily: DailyPuzzle | null,
): CurrentGame<Key> | null {
  return currentGameIn(readStoredJson<unknown>(CURRENT_GAMES_KEY), game, daily);
}

/** What is kept of games in progress, only to see whether it has changed. */
export function readCurrentGamesText(): string | null {
  return readStorageItem(CURRENT_GAMES_KEY);
}

/** Every game that can be gone on with on this day. */
export function readGamesInProgress(todayKey: string): GameInProgress[] {
  return gamesInProgress(readStoredJson<unknown>(CURRENT_GAMES_KEY), todayKey);
}

/** Keeps a game in progress, or forgets it with null. False when that fails. */
export function writeCurrentGame<Key extends GameKey>(
  game: Key,
  daily: DailyPuzzle | null,
  current: CurrentGame<Key> | null,
): boolean {
  const saved = readStoredJson<unknown>(CURRENT_GAMES_KEY);
  return writeStoredJson(
    CURRENT_GAMES_KEY,
    withCurrentGame(saved, game, daily, current),
  );
}

/** Reads the ids of the Pixel Picture puzzles that have been shown. */
export function readSeenPictures(): string[] {
  return readStoredIds(PIXEL_PICTURES_KEY);
}

/** Remembers them. Returns false when the write fails. */
export function writeSeenPictures(ids: readonly string[]): boolean {
  return writeStoredJson(PIXEL_PICTURES_KEY, ids);
}

/** Reads the page ids of favourite games. */
export function readFavouriteGames(): string[] {
  return readStoredIds(FAVOURITE_GAMES_KEY);
}

/** Saves them. Returns false when the write fails. */
export function writeFavouriteGames(ids: readonly string[]): boolean {
  return writeStoredJson(FAVOURITE_GAMES_KEY, ids);
}

/** Reads best game results; missing or invalid parts count as "no best yet". */
export function readGameRecords(): GameRecords {
  return sanitizeGameRecords(readStoredJson<unknown>(GAMES_KEY));
}

/** Saves best game results. Returns false when the write fails. */
export function writeGameRecords(records: GameRecords): boolean {
  return writeStoredJson(GAMES_KEY, sanitizeGameRecords(records));
}

/** Reads finished daily puzzles; missing or invalid parts are left out. */
export function readDailyRecords(): DailyRecords {
  return sanitizeDailyRecords(readStoredJson<unknown>(DAILY_KEY));
}

/** Saves finished daily puzzles. Returns false when the write fails. */
export function writeDailyRecords(records: DailyRecords): boolean {
  return writeStoredJson(DAILY_KEY, sanitizeDailyRecords(records));
}

/** Reads the settings; missing or invalid parts get their default. */
export function readSettings(): Settings {
  return sanitizeSettings(readStoredJson<unknown>(SETTINGS_KEY));
}

/** Saves the settings. Returns false when the write fails. */
export function writeSettings(settings: Settings): boolean {
  return writeStoredJson(SETTINGS_KEY, settings);
}

/** Where each part of a backup is kept. A new key must be added here. */
const BACKUP_KEYS = {
  history: HISTORY_KEY,
  saved: SAVED_ACTIVITY_IDS_KEY,
  games: GAMES_KEY,
  gameLevels: GAME_LEVELS_KEY,
  pixelPictures: PIXEL_PICTURES_KEY,
  favouriteGames: FAVOURITE_GAMES_KEY,
  daily: DAILY_KEY,
  currentGames: CURRENT_GAMES_KEY,
  settings: SETTINGS_KEY,
} as const satisfies Record<keyof BackupData, string>;

const BACKUP_PARTS = Object.keys(BACKUP_KEYS) as (keyof BackupData)[];

/** Everything Unbored keeps on this device, for a backup. */
export function readAllData(): BackupData {
  return sanitizeBackupData(
    Object.fromEntries(
      BACKUP_PARTS.map((part) => [
        part,
        // Settings that were never changed are the defaults.
        readStoredJson<unknown>(BACKUP_KEYS[part]) ?? {},
      ]),
    ),
  );
}

/**
 * Replaces everything with a backup, or changes nothing and returns false. Open
 * the page afresh afterwards: pages kept in memory still have the old data.
 */
export function replaceAllData(data: BackupData): boolean {
  const parts = BACKUP_PARTS.filter((part) => data[part] !== null);
  const before = parts.map(
    (part) => [BACKUP_KEYS[part], readStorageItem(BACKUP_KEYS[part])] as const,
  );
  if (parts.every((part) => writeStoredJson(BACKUP_KEYS[part], data[part]))) {
    return true;
  }
  // All the new parts go first, so that there is room for the old ones.
  for (const [key] of before) {
    removeStorageItem(key);
  }
  for (const [key, value] of before) {
    if (value !== null) {
      writeStorageItem(key, value);
    }
  }
  return false;
}
