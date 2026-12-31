"use client";

import { useCallback, useSyncExternalStore } from "react";

import { toggleSavedId } from "@/lib/saved";
import {
  FAVOURITE_GAMES_KEY,
  readFavouriteGames,
  writeFavouriteGames,
} from "@/lib/storage";
import type { GameId } from "@/types/games";

const listeners = new Set<() => void>();
const NO_IDS: readonly string[] = [];

// Keep the snapshot reference stable between reads so React does not loop.
let cachedKey: string | null = null;
let cachedIds = NO_IDS;

function getSnapshot(): readonly string[] {
  const ids = readFavouriteGames();
  const key = JSON.stringify(ids);
  if (key !== cachedKey) {
    cachedKey = key;
    cachedIds = ids;
  }
  return cachedIds;
}

function getServerSnapshot(): readonly string[] {
  return NO_IDS;
}

function subscribe(listener: () => void): () => void {
  function handleStorage(event: StorageEvent) {
    if (event.key === null || event.key === FAVOURITE_GAMES_KEY) {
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

/** Page ids of favourite games; none on the server and while hydrating. */
export function useFavouriteGames() {
  const favouriteIds = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const toggleFavourite = useCallback((id: GameId) => {
    writeFavouriteGames(toggleSavedId(readFavouriteGames(), id));
    for (const listener of listeners) {
      listener();
    }
  }, []);

  return { favouriteIds, toggleFavourite };
}
