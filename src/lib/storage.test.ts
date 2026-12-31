import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  CURRENT_GAMES_KEY,
  GAMES_KEY,
  HISTORY_KEY,
  SAVED_ACTIVITY_IDS_KEY,
  readCurrentGame,
  readGameRecords,
  readHistory,
  readSavedActivityIds,
  readStorageItem,
  readStoredJson,
  writeCurrentGame,
  writeGameRecords,
  writeHistory,
  writeSavedActivityIds,
  writeStorageItem,
  writeStoredJson,
  GAME_LEVELS_KEY,
  readLastLevel,
  writeLastLevel,
  PIXEL_PICTURES_KEY,
  readSeenPictures,
  writeSeenPictures,
} from "@/lib/storage";
import { createMemoryGame } from "@/lib/games/memory";
import type { HistoryEntry } from "@/types/history";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("saved activity ids storage", () => {
  it("uses a versioned localStorage key", () => {
    expect(SAVED_ACTIVITY_IDS_KEY).toBe("unbored:v1:saved");
  });

  it("returns an empty list when nothing is stored", () => {
    expect(readSavedActivityIds()).toEqual([]);
  });

  it("round-trips saved ids through localStorage", () => {
    expect(writeSavedActivityIds(["a", "b"])).toBe(true);

    expect(localStorage.getItem(SAVED_ACTIVITY_IDS_KEY)).toBe('["a","b"]');
    expect(readSavedActivityIds()).toEqual(["a", "b"]);
  });

  it("writes an empty list when everything is unsaved", () => {
    writeSavedActivityIds(["a"]);
    writeSavedActivityIds([]);

    expect(readSavedActivityIds()).toEqual([]);
  });

  it("treats corrupt or wrongly shaped data as empty", () => {
    for (const raw of [
      "not json",
      "null",
      "42",
      '"a"',
      '{"a":1}',
      "[1, 2, 3]",
    ]) {
      localStorage.setItem(SAVED_ACTIVITY_IDS_KEY, raw);
      expect(readSavedActivityIds()).toEqual([]);
    }
  });

  it("keeps only string entries and drops duplicates", () => {
    localStorage.setItem(
      SAVED_ACTIVITY_IDS_KEY,
      JSON.stringify(["a", 1, null, "b", "a", { id: "c" }, "b"]),
    );

    expect(readSavedActivityIds()).toEqual(["a", "b"]);
  });

  it("does not throw when localStorage.getItem throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    expect(readSavedActivityIds()).toEqual([]);
    expect(readStorageItem(SAVED_ACTIVITY_IDS_KEY)).toBeNull();
    expect(readStoredJson(SAVED_ACTIVITY_IDS_KEY)).toBeNull();
  });

  it("does not throw when localStorage.setItem throws", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });

    expect(writeSavedActivityIds(["a"])).toBe(false);
    expect(writeStorageItem("unbored:v1:test", "value")).toBe(false);
    expect(writeStoredJson("unbored:v1:test", ["a"])).toBe(false);
    expect(() => writeSavedActivityIds(["a"])).not.toThrow();
  });

  it("does not throw when reading window.localStorage throws", () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "localStorage");
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new Error("storage is disabled");
      },
    });

    try {
      expect(readSavedActivityIds()).toEqual([]);
      expect(writeSavedActivityIds(["a"])).toBe(false);
      expect(() => writeSavedActivityIds(["a"])).not.toThrow();
    } finally {
      if (descriptor !== undefined) {
        Object.defineProperty(window, "localStorage", descriptor);
      }
    }
  });

  it("does nothing when there is no window (server rendering)", () => {
    vi.stubGlobal("window", undefined);

    expect(readSavedActivityIds()).toEqual([]);
    expect(readStorageItem(SAVED_ACTIVITY_IDS_KEY)).toBeNull();
    expect(writeSavedActivityIds(["a"])).toBe(false);
    expect(writeStorageItem("unbored:v1:test", "value")).toBe(false);
  });

  it("ignores unrelated localStorage keys", () => {
    localStorage.setItem("unbored:other", '["x"]');

    expect(readSavedActivityIds()).toEqual([]);
  });
});

function historyEntry(
  id: string,
  overrides: Partial<HistoryEntry> = {},
): HistoryEntry {
  return {
    id,
    activityId: "activity",
    completedAt: "2026-12-18T10:00:00.000Z",
    minutesSpent: 5,
    finishedEarly: false,
    ...overrides,
  };
}

describe("history storage", () => {
  it("uses a versioned localStorage key", () => {
    expect(HISTORY_KEY).toBe("unbored:v1:history");
  });

  it("returns an empty list when nothing is stored", () => {
    expect(readHistory()).toEqual([]);
  });

  it("round-trips valid history entries through localStorage", () => {
    const entries = [
      historyEntry("one"),
      historyEntry("two", { minutesSpent: 15, finishedEarly: true }),
    ];

    expect(writeHistory(entries)).toBe(true);

    expect(JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]")).toEqual(
      entries,
    );
    expect(readHistory()).toEqual(entries);
  });

  it("treats corrupt or wrongly shaped data as empty", () => {
    for (const raw of [
      "not json",
      "null",
      "42",
      '"text"',
      '{"id":"one"}',
      "[1, 2, 3]",
    ]) {
      localStorage.setItem(HISTORY_KEY, raw);
      expect(readHistory()).toEqual([]);
    }
  });

  it("drops invalid entries on read and strips extra fields", () => {
    const good = historyEntry("good");
    const localStorageRaw = [
      good,
      null,
      42,
      "text",
      { ...good, id: "" },
      { ...good, id: 7 },
      { ...good, activityId: "" },
      { ...good, activityId: null },
      { ...good, completedAt: "not a date" },
      { ...good, completedAt: 123456 },
      { ...good, minutesSpent: -1 },
      { ...good, minutesSpent: "5" },
      { ...good, minutesSpent: Number.NaN },
      { ...good, finishedEarly: "no" },
      { ...good, id: "second", extra: "ignored" },
    ];
    localStorage.setItem(HISTORY_KEY, JSON.stringify(localStorageRaw));

    expect(readHistory()).toEqual([good, historyEntry("second")]);
  });

  it("keeps at most the latest 500 entries on read and write", () => {
    const entries = Array.from({ length: 505 }, (_, index) =>
      historyEntry(`entry-${index}`, {
        completedAt: new Date(Date.UTC(2026, 0, 1, 0, 0, index)).toISOString(),
      }),
    );

    localStorage.setItem(HISTORY_KEY, JSON.stringify(entries));
    const read = readHistory();
    expect(read).toHaveLength(500);
    expect(read[0].id).toBe("entry-5");
    expect(read[499].id).toBe("entry-504");

    expect(writeHistory(entries)).toBe(true);
    const stored = JSON.parse(
      localStorage.getItem(HISTORY_KEY) ?? "[]",
    ) as HistoryEntry[];
    expect(stored).toHaveLength(500);
    expect(stored[0].id).toBe("entry-5");
    expect(stored[499].id).toBe("entry-504");
  });

  it("does not throw when localStorage.getItem throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    expect(readHistory()).toEqual([]);
  });

  it("does not throw when localStorage.setItem throws", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });

    expect(writeHistory([historyEntry("one")])).toBe(false);
    expect(() => writeHistory([historyEntry("one")])).not.toThrow();
  });

  it("does not throw when reading window.localStorage throws", () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, "localStorage");
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new Error("storage is disabled");
      },
    });

    try {
      expect(readHistory()).toEqual([]);
      expect(writeHistory([historyEntry("one")])).toBe(false);
    } finally {
      if (descriptor !== undefined) {
        Object.defineProperty(window, "localStorage", descriptor);
      }
    }
  });

  it("does nothing when there is no window (server rendering)", () => {
    vi.stubGlobal("window", undefined);

    expect(readHistory()).toEqual([]);
    expect(writeHistory([historyEntry("one")])).toBe(false);
  });

  it("keeps history separate from saved activities", () => {
    localStorage.setItem(SAVED_ACTIVITY_IDS_KEY, '["a"]');
    localStorage.setItem("unbored:other", "value");

    expect(readHistory()).toEqual([]);
    expect(readSavedActivityIds()).toEqual(["a"]);
  });
});

describe("game records storage", () => {
  const records = {
    memory: { easy: { moves: 9, timeMs: 42_000 } },
    tileSlide: { normal: { moves: 120, timeMs: 300_000 } },
    wordScramble: { hard: { solved: 7, hints: 3, timeMs: 240_000 } },
    miniSudoku: { "6-harder": { hints: 0, timeMs: 400_000 } },
    goodnightWindows: { easy: { moves: 9, par: 7, hints: 1, timeMs: 80_000 } },
    pixelPicture: { hard: { hints: 2, timeMs: 95_000 } },
  };

  it("uses a versioned key and round-trips", () => {
    expect(GAMES_KEY).toBe("unbored:v1:games");
    expect(readGameRecords()).toEqual({
      memory: {},
      tileSlide: {},
      wordScramble: {},
      miniSudoku: {},
      goodnightWindows: {},
      pixelPicture: {},
    });
    expect(writeGameRecords(records)).toBe(true);
    expect(readGameRecords()).toEqual(records);
  });

  it.each([
    "not json",
    "null",
    "[]",
    "{}",
    '{"memory":7}',
    '{"memory":{"easy":{"moves":-1,"timeMs":2}}}',
  ])("treats bad or old data %s as no best yet", (raw) => {
    localStorage.setItem(GAMES_KEY, raw);
    expect(readGameRecords()).toEqual({
      memory: {},
      tileSlide: {},
      wordScramble: {},
      miniSudoku: {},
      goodnightWindows: {},
      pixelPicture: {},
    });
  });

  it("does not throw when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(readGameRecords()).toEqual({
      memory: {},
      tileSlide: {},
      wordScramble: {},
      miniSudoku: {},
      goodnightWindows: {},
      pixelPicture: {},
    });
    expect(writeGameRecords(records)).toBe(false);
  });
});

describe("seen pictures storage", () => {
  it("round-trips, and reads anything else as none", () => {
    localStorage.clear();
    expect(readSeenPictures()).toEqual([]);
    expect(writeSeenPictures(["heart", "key"])).toBe(true);
    expect(readSeenPictures()).toEqual(["heart", "key"]);
    localStorage.setItem(PIXEL_PICTURES_KEY, '{"heart":1}');
    expect(readSeenPictures()).toEqual([]);
  });
});

describe("last level storage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("starts at the easiest level, and remembers each game's own", () => {
    expect(readLastLevel("miniSudoku")).toBe("4-easy");
    writeLastLevel("miniSudoku", "6-harder");
    writeLastLevel("tileSlide", "normal");
    expect(readLastLevel("miniSudoku")).toBe("6-harder");
    expect(readLastLevel("tileSlide")).toBe("normal");
    expect(readLastLevel("memory")).toBe("easy");
  });

  it.each(["oops", "[]", "null", '{"memory":"normal"}', '{"memory":3}'])(
    "falls back to the easiest level for %s",
    (saved) => {
      localStorage.setItem(GAME_LEVELS_KEY, saved);
      expect(readLastLevel("memory")).toBe("easy");
      writeLastLevel("memory", "hard");
      expect(readLastLevel("memory")).toBe("hard");
    },
  );
});

describe("games in progress storage", () => {
  const current = {
    state: createMemoryGame("easy", () => 0.4),
    elapsedMs: 1200,
    started: true,
  };

  it("uses a versioned localStorage key and round-trips a game", () => {
    expect(CURRENT_GAMES_KEY).toBe("unbored:v1:current-games");
    expect(readCurrentGame("memory", null)).toBeNull();
    expect(writeCurrentGame("memory", null, current)).toBe(true);
    expect(readCurrentGame("memory", null)).toEqual(current);
    writeCurrentGame("memory", null, null);
    expect(readCurrentGame("memory", null)).toBeNull();
  });

  it("ignores corrupt data, and can write over it", () => {
    for (const raw of ["{", "null", "[]", '"x"', '{"memory":3}']) {
      localStorage.setItem(CURRENT_GAMES_KEY, raw);
      expect(readCurrentGame("memory", null)).toBeNull();
      writeCurrentGame("memory", null, current);
      expect(readCurrentGame("memory", null)).toEqual(current);
    }
  });
});

describe("results saved before the levels were renamed", () => {
  it("keep their ids, so best results and last levels still load", () => {
    localStorage.setItem(
      GAMES_KEY,
      '{"tileSlide":{"normal":{"moves":90,"timeMs":5000}},"miniSudoku":{"4-harder":{"hints":0,"timeMs":6000},"6-harder":{"hints":1,"timeMs":7000}}}',
    );
    localStorage.setItem(
      GAME_LEVELS_KEY,
      '{"tileSlide":"normal","miniSudoku":"6-harder"}',
    );
    expect(readGameRecords()).toMatchObject({
      tileSlide: { normal: { moves: 90, timeMs: 5000 } },
      miniSudoku: {
        "4-harder": { hints: 0, timeMs: 6000 },
        "6-harder": { hints: 1, timeMs: 7000 },
      },
    });
    expect(readLastLevel("tileSlide")).toBe("normal");
    expect(readLastLevel("miniSudoku")).toBe("6-harder");
  });
});
