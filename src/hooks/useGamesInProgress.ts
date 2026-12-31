"use client";

import { useSyncExternalStore } from "react";

import { useToday } from "@/hooks/useToday";
import type { GameInProgress } from "@/lib/games/current-games";
import {
  CURRENT_GAMES_KEY,
  readCurrentGamesText,
  readGamesInProgress,
} from "@/lib/storage";

const NONE: readonly GameInProgress[] = [];

// Checking what is stored takes work, so only do it when something changed.
let cachedKey: string | null = null;
let cachedGames = NONE;

function gamesOn(todayKey: string): readonly GameInProgress[] {
  const key = `${todayKey} ${readCurrentGamesText()}`;
  if (key !== cachedKey) {
    cachedKey = key;
    cachedGames = readGamesInProgress(todayKey);
  }
  return cachedGames;
}

/** A game is played on a page of its own, so only other tabs need watching. */
function subscribe(listener: () => void): () => void {
  function handleStorage(event: StorageEvent) {
    if (event.key === null || event.key === CURRENT_GAMES_KEY) {
      listener();
    }
  }
  window.addEventListener("storage", handleStorage);
  return () => window.removeEventListener("storage", handleStorage);
}

/** Games that can be gone on with; empty on the server and while hydrating. */
export function useGamesInProgress(): readonly GameInProgress[] {
  const today = useToday();
  return useSyncExternalStore(
    subscribe,
    () => (today === null ? NONE : gamesOn(today)),
    () => NONE,
  );
}
