import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PIXEL_PICTURES } from "@/data/pixel-pictures";
import {
  BACKUP_VERSION,
  MAX_BACKUP_BYTES,
  backupFileName,
  createBackup,
  describeRestore,
  parseBackup,
  summariseBackup,
  type BackupProblem,
} from "@/lib/backup";
import { dailyPuzzleFor } from "@/lib/daily";
import { createLightsGame, pressLight } from "@/lib/games/lights";
import { createMemoryGame, flipCard } from "@/lib/games/memory";
import { createPixelGame, giveHint } from "@/lib/games/pixel-picture";
import { seededRandom } from "@/lib/games/random";
import { createSudokuGame } from "@/lib/games/sudoku";
import { createTileSlideGame, moveTile } from "@/lib/games/tile-slide";
import { createWordScrambleGame, skipWord } from "@/lib/games/word-scramble";
import {
  HISTORY_KEY,
  SETTINGS_KEY,
  readAllData,
  readCurrentGame,
  readHistory,
  readSettings,
  replaceAllData,
  writeCurrentGame,
  writeDailyRecords,
  writeFavouriteGames,
  writeGameRecords,
  writeHistory,
  writeLastLevel,
  writeSavedActivityIds,
  writeSeenPictures,
  writeSettings,
} from "@/lib/storage";
import { plainSpaces } from "@/lib/text";
import type { HistoryEntry } from "@/types/history";

const NOW = new Date(2026, 11, 31, 12);
const TODAY = dailyPuzzleFor("2026-12-31");
const LIGHTS_PLAY = {
  game: "goodnightWindows",
  level: "medium",
  result: { moves: 7, par: 6, hints: 0, timeMs: 83_000 },
} as const;

/** One entry on each of the last days, the newest today. */
function historyOf(days: number): HistoryEntry[] {
  return Array.from({ length: days }, (_, index) => ({
    id: `entry-${index}`,
    activityId: "learn-a-folk-dance",
    completedAt: new Date(2026, 11, 31 - days + 1 + index, 9).toISOString(),
    minutesSpent: 15,
    finishedEarly: index % 2 === 0,
    ...(index === 0 ? { play: LIGHTS_PLAY } : {}),
  }));
}

/** Something in every place the app keeps data. */
function fillStorage() {
  const random = seededRandom("backup");
  const kept = { elapsedMs: 4000, started: true };
  writeHistory(historyOf(4));
  writeSavedActivityIds(["learn-a-folk-dance", "word-scramble"]);
  writeGameRecords({
    memory: { easy: { moves: 9, timeMs: 42_000 } },
    tileSlide: { normal: { moves: 120, timeMs: 300_000 } },
    wordScramble: { hard: { solved: 7, hints: 3, timeMs: 240_000 } },
    miniSudoku: { "6-harder": { hints: 0, timeMs: 400_000 } },
    goodnightWindows: { easy: { moves: 9, par: 7, hints: 1, timeMs: 80_000 } },
    pixelPicture: { hard: { hints: 2, timeMs: 95_000 } },
  });
  writeLastLevel("tileSlide", "normal");
  writeLastLevel("miniSudoku", "6-harder");
  writeSeenPictures(["heart", "house"]);
  writeFavouriteGames(["pixel-picture", "memory-match"]);
  writeDailyRecords({
    completed: { "2026-12-24": LIGHTS_PLAY, "2026-12-30": null },
  });
  writeCurrentGame("memory", null, {
    ...kept,
    state: flipCard(createMemoryGame("medium", random), 0),
  });
  const slide = createTileSlideGame("normal", random);
  const moved = slide.tiles
    .map((tile) => moveTile(slide, tile))
    .find((next) => next !== slide);
  writeCurrentGame("tileSlide", null, { ...kept, state: moved ?? slide });
  writeCurrentGame("wordScramble", null, {
    ...kept,
    state: skipWord(createWordScrambleGame("hard", random)),
  });
  writeCurrentGame("miniSudoku", null, {
    ...kept,
    state: createSudokuGame("6-easy", random),
  });
  writeCurrentGame("goodnightWindows", null, {
    ...kept,
    started: false,
    state: createLightsGame("hard", random),
  });
  writeCurrentGame("pixelPicture", null, {
    ...kept,
    state: giveHint(createPixelGame("easy", PIXEL_PICTURES.easy[1]), 0),
  });
  writeCurrentGame("goodnightWindows", TODAY, {
    ...kept,
    state: pressLight(createLightsGame("medium", random), 5),
  });
  writeSettings({ theme: "dark", unwindSound: true });
}

/** Everything in storage, whatever its key. */
const storage = () =>
  Object.fromEntries(
    Object.entries({ ...localStorage })
      .toSorted()
      .map(([key, value]) => [key, JSON.parse(value as string)]),
  );

function restore(text: string) {
  const result = parseBackup(text);
  if (!result.ok) {
    throw new Error(result.problem);
  }
  return replaceAllData(result.backup.data);
}

const problemOf = (text: string) => {
  const result = parseBackup(text);
  return result.ok ? null : result.problem;
};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("a backup", () => {
  it("gives back exactly the same data on an empty device", () => {
    fillStorage();
    const before = storage();
    // Every key the app has, so that a new one is not forgotten here.
    expect(Object.keys(before)).toEqual([
      "unbored:v1:current-games",
      "unbored:v1:daily",
      "unbored:v1:favourite-games",
      "unbored:v1:game-levels",
      "unbored:v1:games",
      "unbored:v1:history",
      "unbored:v1:pixel-pictures",
      "unbored:v1:saved",
      "unbored:v1:settings",
    ]);
    expect(Object.keys(before["unbored:v1:current-games"])).toHaveLength(7);
    const text = createBackup(readAllData(), NOW);

    localStorage.clear();
    expect(restore(text)).toBe(true);
    expect(storage()).toEqual(before);
    expect(createBackup(readAllData(), NOW)).toBe(text);
  });

  it("replaces what is there instead of adding to it", () => {
    const empty = createBackup(readAllData(), NOW);
    fillStorage();
    expect(restore(empty)).toBe(true);
    expect(readHistory()).toEqual([]);
    expect(readCurrentGame("memory", null)).toBeNull();
    expect(readSettings().theme).toBe("device");
  });

  it("has a version, a date and a name with the local day", () => {
    expect(JSON.parse(createBackup(readAllData(), NOW))).toMatchObject({
      app: "unbored",
      version: BACKUP_VERSION,
      exportedAt: NOW.toISOString(),
    });
    expect(backupFileName(new Date(2026, 11, 31, 23, 59))).toBe(
      "unbored-backup-2026-12-31.json",
    );
  });

  it("is summed up before it is restored", () => {
    fillStorage();
    const data = readAllData();
    expect(plainSpaces(summariseBackup(data, NOW))).toBe(
      "4 history entries, 2 saved, streak 4 days",
    );
    expect(
      plainSpaces(
        summariseBackup({ ...data, history: historyOf(1), saved: [] }, NOW),
      ),
    ).toBe("1 history entry, 0 saved, streak 1 day");
    expect(describeRestore({ data, exportedAt: NOW }, NOW)).toMatch(
      /^Backup from 31 December 2026: .* It replaces everything/,
    );
  });
});

/**
 * A backup from before games, daily puzzles and settings were kept. Never change
 * it: files like this must always restore.
 */
const OLD_BACKUP = `{
  "app": "unbored",
  "version": 1,
  "exportedAt": "2026-12-18T10:00:00.000Z",
  "data": {
    "history": [
      {
        "id": "old-1",
        "activityId": "learn-a-folk-dance",
        "completedAt": "2026-12-18T09:00:00.000Z",
        "minutesSpent": 20,
        "finishedEarly": false
      }
    ],
    "saved": ["learn-a-folk-dance"]
  }
}`;

describe("an older backup", () => {
  it("restores, with defaults for what it does not have", () => {
    fillStorage();
    expect(restore(OLD_BACKUP)).toBe(true);
    const data = readAllData();
    expect(data.history).toEqual(JSON.parse(OLD_BACKUP).data.history);
    expect(data.saved).toEqual(["learn-a-folk-dance"]);
    expect(data.games.memory).toEqual({});
    expect(data.daily.completed).toEqual({});
    expect(data.currentGames).toEqual({});
    expect(data.favouriteGames).toEqual([]);
    // It says nothing about settings, so the device keeps its own.
    expect(data.settings).toEqual({ theme: "dark", unwindSound: true });
  });

  it("leaves out only a game that can no longer be gone on with", () => {
    fillStorage();
    const file = JSON.parse(createBackup(readAllData(), NOW));
    file.data.currentGames.pixelPicture.state.picture = "gone";
    expect(restore(JSON.stringify(file))).toBe(true);
    expect(readCurrentGame("pixelPicture", null)).toBeNull();
    expect(readCurrentGame("memory", null)).not.toBeNull();
  });
});

describe("a file that is not a good backup", () => {
  const good = () => {
    fillStorage();
    return JSON.parse(createBackup(readAllData(), NOW));
  };

  it.each<[string, BackupProblem, string]>([
    ["an empty file", "empty", ""],
    ["only spaces", "empty", " \n\t"],
    ["a large file", "too-large", " ".repeat(MAX_BACKUP_BYTES + 1)],
    ["a picture", "not-a-backup", "\u0089PNG\r\n"],
    ["a list", "not-a-backup", "[]"],
    ["null", "not-a-backup", "null"],
    ["another app's file", "not-a-backup", '{"name":"x","version":1}'],
    ["another app's backup", "not-a-backup", '{"app":"other","version":1}'],
    ["a file without data", "damaged", '{"app":"unbored","version":1}'],
  ])("is refused: %s", (_, problem, text) => {
    expect(problemOf(text)).toBe(problem);
  });

  it("is refused when it was cut off, wherever that was", () => {
    const text = JSON.stringify(good(), null, 2);
    for (const part of [0.1, 0.5, 0.9, 0.999]) {
      expect(problemOf(text.slice(0, text.length * part))).toBe("damaged");
    }
  });

  it("is refused when it comes from a newer version", () => {
    expect(problemOf(JSON.stringify({ ...good(), version: 2 }))).toBe("newer");
  });

  it.each<[string, (file: ReturnType<typeof good>) => void]>([
    ["version", (file) => (file.version = "1")],
    ["date", (file) => (file.exportedAt = "yesterday")],
    ["history", (file) => delete file.data.history],
    ["a history entry", (file) => (file.data.history[1].completedAt = "x")],
    ["a game in history", (file) => (file.data.history[0].play.level = "x")],
    ["saved", (file) => (file.data.saved = {})],
    ["a saved id", (file) => (file.data.saved[0] = 7)],
    ["games", (file) => (file.data.games = [])],
    ["a best result", (file) => (file.data.games.memory.easy.moves = -1)],
    ["levels", (file) => (file.data.gameLevels = "easy")],
    ["pictures", (file) => (file.data.pixelPictures = [null])],
    ["favourite games", (file) => (file.data.favouriteGames = "all")],
    ["daily", (file) => (file.data.daily = {})],
    ["a day", (file) => (file.data.daily.completed["2026-02-31"] = null)],
    [
      "a day's result",
      (file) => (file.data.daily.completed["2026-12-24"].result = {}),
    ],
    ["games in progress", (file) => (file.data.currentGames = [])],
    ["settings", (file) => (file.data.settings = null)],
  ])("is refused when it is damaged in: %s", (_, damage) => {
    const file = good();
    const before = storage();
    damage(file);
    expect(problemOf(JSON.stringify(file))).toBe("damaged");
    expect(storage()).toEqual(before);
  });
});

it("puts everything back when a backup does not fit on the device", () => {
  fillStorage();
  const text = createBackup(readAllData(), NOW);
  writeHistory(historyOf(2));
  writeSettings({ theme: "light", unwindSound: false });
  const before = storage();

  const setItem = Storage.prototype.setItem;
  let refused = false;
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
    this: Storage,
    key,
    value,
  ) {
    if (key === SETTINGS_KEY && !refused) {
      refused = true;
      throw new DOMException("full", "QuotaExceededError");
    }
    setItem.call(this, key, value);
  });
  expect(restore(text)).toBe(false);
  expect(refused).toBe(true);
  expect(storage()).toEqual(before);
  expect(before[HISTORY_KEY]).toHaveLength(2);
});
