"use client";

import { useSyncExternalStore } from "react";

import { useToday } from "@/hooks/useToday";
import { dailyPuzzleFor } from "@/lib/daily";
import type { GameInProgress } from "@/lib/games/current-games";
import {
  CURRENT_GAMES_KEY,
  readCurrentGamesText,
  readGamesInProgress,
  writeCurrentGame,
} from "@/lib/storage";
import type { GameKey } from "@/types/games";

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

const listeners = new Set<() => void>();

type Place = GameKey | "daily";
/** How often the game in each place was discarded since the app was opened. */
const discards = new Map<Place, number>();

const placeOf = (game: GameKey, daily: boolean): Place =>
  daily ? "daily" : game;

/**
 * Changes when this game is discarded on another page, so that its own page,
 * which Next.js may have kept, does not go on with it.
 */
export function discardCount(game: GameKey, daily: boolean): number {
  return discards.get(placeOf(game, daily)) ?? 0;
}

/** Forgets a game in progress, as listed on this day. */
export function discardGame(
  { game, daily }: Pick<GameInProgress, "game" | "daily">,
  todayKey: string,
): void {
  writeCurrentGame(game, daily ? dailyPuzzleFor(todayKey) : null, null);
  discards.set(placeOf(game, daily), discardCount(game, daily) + 1);
  for (const listener of listeners) {
    listener();
  }
}

/**
 * A game is played on a page of its own, so only other tabs and `discardGame`
 * need watching.
 */
function subscribe(listener: () => void): () => void {
  function handleStorage(event: StorageEvent) {
    if (event.key === null || event.key === CURRENT_GAMES_KEY) {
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

/** Games that can be gone on with; empty on the server and while hydrating. */
export function useGamesInProgress(): readonly GameInProgress[] {
  const today = useToday();
  return useSyncExternalStore(
    subscribe,
    () => (today === null ? NONE : gamesOn(today)),
    () => NONE,
  );
}
