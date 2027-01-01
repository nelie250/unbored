"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

import { useToday } from "@/hooks/useToday";
import { appendHistoryEntry } from "@/lib/history";
import {
  calculateStreak,
  calculateStreakOn,
  type StreakSummary,
} from "@/lib/streak";
import { HISTORY_KEY, readHistory, writeHistory } from "@/lib/storage";
import type { HistoryDraft, HistoryEntry } from "@/types/history";

export interface AddHistoryResult {
  entry: HistoryEntry;
  streak: StreakSummary;
  /** True when this completion made the current streak longer than before. */
  streakIncreased: boolean;
}

export interface UseHistoryResult {
  /** Completed activities and games, oldest first. */
  entries: readonly HistoryEntry[];
  /** Current streak, longest streak and completions for today. */
  streak: StreakSummary;
  /** Records a completion and returns the updated streak. */
  addEntry: (draft: HistoryDraft) => AddHistoryResult;
  /** Removes every history entry. */
  clearHistory: () => void;
}

const listeners = new Set<() => void>();
const EMPTY_ENTRIES: readonly HistoryEntry[] = [];
const EMPTY_STREAK: StreakSummary = { current: 0, longest: 0, doneToday: 0 };

// Keep the snapshot reference stable between reads so React does not loop.
let cachedKey: string | null = null;
let cachedEntries: readonly HistoryEntry[] = EMPTY_ENTRIES;

function getSnapshot(): readonly HistoryEntry[] {
  const entries = readHistory();
  const key = JSON.stringify(entries);
  if (key !== cachedKey) {
    cachedKey = key;
    cachedEntries = entries;
  }
  return cachedEntries;
}

/** The server and hydration pass always start empty (no hydration mismatch). */
function getServerSnapshot(): readonly HistoryEntry[] {
  return EMPTY_ENTRIES;
}

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

function handleStorageEvent(event: StorageEvent): void {
  if (event.key === null || event.key === HISTORY_KEY) {
    notifyListeners();
  }
}

let storageEventsAttached = false;

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!storageEventsAttached && typeof window !== "undefined") {
    window.addEventListener("storage", handleStorageEvent);
    storageEventsAttached = true;
  }
  return () => {
    listeners.delete(listener);
    if (
      listeners.size === 0 &&
      storageEventsAttached &&
      typeof window !== "undefined"
    ) {
      window.removeEventListener("storage", handleStorageEvent);
      storageEventsAttached = false;
    }
  };
}

function createEntryId(): string {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }
  return `history-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

/**
 * Reads history from localStorage and keeps every hook instance in sync.
 *
 * Uses `useSyncExternalStore` with an empty server snapshot so the first
 * render matches the server HTML; real history appears after hydration.
 */
export function useHistory(): UseHistoryResult {
  const entries = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const addEntry = useCallback((draft: HistoryDraft): AddHistoryResult => {
    const now = new Date();
    const completedAt = draft.completedAt ?? now.toISOString();

    const entry: HistoryEntry = {
      id: createEntryId(),
      activityId: draft.activityId,
      completedAt,
      minutesSpent: draft.minutesSpent,
      finishedEarly: draft.finishedEarly,
      ...(draft.play ? { play: draft.play } : {}),
    };

    const current = readHistory();
    const previousStreak = calculateStreak(current, now);
    const next = appendHistoryEntry(current, entry);
    writeHistory(next);
    notifyListeners();

    const streak = calculateStreak(next, now);
    return {
      entry,
      streak,
      streakIncreased: streak.current > previousStreak.current,
    };
  }, []);

  const clearHistory = useCallback(() => {
    writeHistory([]);
    notifyListeners();
  }, []);

  // The day is unknown during prerender and hydration, when there is no history
  // yet either. A new day counts again, also on a page that stays open.
  const today = useToday();
  const streak = useMemo(
    () => (today === null ? EMPTY_STREAK : calculateStreakOn(entries, today)),
    [entries, today],
  );

  return { entries, streak, addEntry, clearHistory };
}
