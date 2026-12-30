"use client";

import { useCallback, useSyncExternalStore } from "react";

import { EMPTY_DAILY_RECORDS, withDayDone } from "@/lib/daily";
import { DAILY_KEY, readDailyRecords, writeDailyRecords } from "@/lib/storage";
import type { DailyRecords } from "@/types/daily";
import type { GamePlay } from "@/types/games";

const listeners = new Set<() => void>();

// Keep the snapshot reference stable between reads so React does not loop.
let cachedKey: string | null = null;
let cachedRecords: DailyRecords = EMPTY_DAILY_RECORDS;

function getSnapshot(): DailyRecords {
  const records = readDailyRecords();
  const key = JSON.stringify(records);
  if (key !== cachedKey) {
    cachedKey = key;
    cachedRecords = records;
  }
  return cachedRecords;
}

function getServerSnapshot(): DailyRecords {
  return EMPTY_DAILY_RECORDS;
}

function subscribe(listener: () => void): () => void {
  function handleStorage(event: StorageEvent) {
    if (event.key === null || event.key === DAILY_KEY) {
      listener();
    }
  }
  listeners.add(listener);
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

/** Finished daily puzzles; empty on the server and while hydrating. */
export function useDailyRecords() {
  const records = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const addDay = useCallback((dayKey: string, play: GamePlay) => {
    writeDailyRecords(withDayDone(readDailyRecords(), dayKey, play));
    for (const listener of listeners) {
      listener();
    }
  }, []);

  return { records, addDay };
}
