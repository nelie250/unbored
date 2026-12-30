"use client";

import { useCallback, useSyncExternalStore } from "react";

import { EMPTY_GAME_RECORDS, withResult } from "@/lib/games/records";
import { GAMES_KEY, readGameRecords, writeGameRecords } from "@/lib/storage";
import type {
  GameKey,
  GameLevel,
  GameRecords,
  GameResults,
} from "@/types/games";

const listeners = new Set<() => void>();

// Keep the snapshot reference stable between reads so React does not loop.
let cachedKey: string | null = null;
let cachedRecords: GameRecords = EMPTY_GAME_RECORDS;

function getSnapshot(): GameRecords {
  const records = readGameRecords();
  const key = JSON.stringify(records);
  if (key !== cachedKey) {
    cachedKey = key;
    cachedRecords = records;
  }
  return cachedRecords;
}

function getServerSnapshot(): GameRecords {
  return EMPTY_GAME_RECORDS;
}

function subscribe(listener: () => void): () => void {
  function handleStorage(event: StorageEvent) {
    if (event.key === null || event.key === GAMES_KEY) {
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

/** Best results from localStorage; empty on the server and while hydrating. */
export function useGameRecords() {
  const records = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  /** Saves the result if it is a new best, and says whether it was. */
  const addResult = useCallback(
    <Key extends GameKey>(
      game: Key,
      level: GameLevel<Key>,
      result: GameResults[Key],
    ): boolean => {
      const current = readGameRecords();
      const next = withResult(current, game, level, result);
      if (next === current) {
        return false;
      }
      writeGameRecords(next);
      for (const listener of listeners) {
        listener();
      }
      return true;
    },
    [],
  );

  return { records, addResult };
}
