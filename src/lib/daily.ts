import { dayNumberFromKey, formatShortDay, weekdayOf } from "@/lib/calendar";
import { gameByKey } from "@/lib/games/catalog";
import { createLightsGame } from "@/lib/games/lights";
import { seededRandom } from "@/lib/games/random";
import {
  formatHints,
  formatMoves,
  formatWords,
  sanitizeGamePlay,
} from "@/lib/games/records";
import { streakFromDays, type StreakSummary } from "@/lib/streak";
import { plainSpaces } from "@/lib/text";
import type { DailyPuzzle, DailyRecords } from "@/types/daily";
import type { GameKey, GameLevel, GamePlay, GameResult } from "@/types/games";

type Slot<Key extends GameKey> = { game: Key; level: GameLevel<Key> };
type AnySlot = { [Key in GameKey]: Slot<Key> }[GameKey];

/** One puzzle for each day of the week, starting on Sunday. */
export const DAILY_ROTATION: readonly AnySlot[] = [
  { game: "pixelPicture", level: "medium" },
  { game: "memory", level: "medium" },
  { game: "wordScramble", level: "medium" },
  { game: "tileSlide", level: "easy" },
  { game: "goodnightWindows", level: "medium" },
  { game: "miniSudoku", level: "6-easy" },
  { game: "wordScramble", level: "hard" },
];

function slotFor(dayKey: string): AnySlot {
  return DAILY_ROTATION[weekdayOf(dayNumberFromKey(dayKey) ?? 0)];
}

/** The puzzle for a local day; the same for everyone with that date. */
export function dailyPuzzleFor(dayKey: string): DailyPuzzle {
  return { dayKey, ...slotFor(dayKey) };
}

/**
 * The fewest moves that solve the day's puzzle, or null for a game without a
 * par. It deals the puzzle from the same seed as the game's own screen.
 */
export function dailyPar(dayKey: string): number | null {
  const slot = slotFor(dayKey);
  return slot.game === "goodnightWindows"
    ? createLightsGame(slot.level, seededRandom(dayKey)).par
    : null;
}

export const EMPTY_DAILY_RECORDS: DailyRecords = { completed: {} };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Turns anything found in storage into valid records. Unknown dates are
 * dropped. A day whose result cannot be read stays, so the streak survives.
 */
export function sanitizeDailyRecords(value: unknown): DailyRecords {
  const saved =
    isRecord(value) && isRecord(value.completed) ? value.completed : {};
  return {
    completed: Object.fromEntries(
      Object.entries(saved)
        .filter(([dayKey]) => dayNumberFromKey(dayKey) !== null)
        .map(([dayKey, play]) => [dayKey, sanitizeGamePlay(play)]),
    ),
  };
}

export function isDayDone({ completed }: DailyRecords, dayKey: string) {
  return Object.hasOwn(completed, dayKey);
}

/** Adds a finished puzzle. Only the first finish of a day is kept. */
export function withDayDone(
  records: DailyRecords,
  dayKey: string,
  play: GamePlay,
): DailyRecords {
  return isDayDone(records, dayKey)
    ? records
    : { ...records, completed: { ...records.completed, [dayKey]: play } };
}

/**
 * Days in a row with that day's puzzle done. It counts the puzzle's own date,
 * so one started before midnight and finished after still counts for its day.
 */
export function dailyStreak(
  { completed }: DailyRecords,
  todayKey: string,
): StreakSummary {
  const days = Object.keys(completed)
    .map(dayNumberFromKey)
    .filter((day) => day !== null);
  return streakFromDays(days, dayNumberFromKey(todayKey) ?? 0);
}

/** "solved, par +1", "solved, 14 moves" or "8 of 10 words" */
function shareScore(result: GameResult): string {
  if ("solved" in result) {
    return formatWords(result.solved);
  }
  if ("par" in result) {
    const over = result.moves - result.par;
    const hints = result.hints === 0 ? "" : `, ${formatHints(result.hints)}`;
    return `solved, ${over === 0 ? "on par" : `par +${over}`}${hints}`;
  }
  return `solved, ${"moves" in result ? formatMoves(result.moves) : formatHints(result.hints)}`;
}

/**
 * "Unbored Daily · 31 Dec · Goodnight Windows · solved, par +1". It never holds
 * anything about the answer or the player.
 */
export function formatDailyShare(dayKey: string, play: GamePlay): string {
  const parts = [
    "Unbored Daily",
    formatShortDay(dayKey),
    gameByKey(play.game).name,
    shareScore(play.result),
  ];
  return plainSpaces(parts.join(" · "));
}
