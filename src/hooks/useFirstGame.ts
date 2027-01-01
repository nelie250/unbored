"use client";

import { useEffect, useEffectEvent, useRef } from "react";

import { useDailyPuzzle } from "@/hooks/useDailyPuzzle";
import { discardCount } from "@/hooks/useGamesInProgress";
import type { GameStates } from "@/lib/games/current-games";
import { levelOf } from "@/lib/games/records";
import { readLastLevel } from "@/lib/storage";
import type { GameKey, GameLevel } from "@/types/games";

/**
 * Starts a game as soon as its page opens. It goes on with the one that was not
 * finished, if there is one. Otherwise it deals a new one: at the day's level in the daily
 * puzzle, or else at the level played last. It waits for the page to be ready,
 * because the server knows neither what is saved nor the random numbers.
 */
export function useFirstGame<Key extends GameKey>(
  game: Key,
  resume: () => GameStates[Key] | null,
  show: (state: GameStates[Key]) => void,
  start: (level: GameLevel<Key>) => void,
) {
  const daily = useDailyPuzzle();
  // Next.js runs effects again when it shows a kept page; the game that was
  // being played there must stay, unless it was discarded on Home since.
  const openedAt = useRef<number | null>(null);
  const isDaily = daily !== null;

  const open = useEffectEvent(() => {
    const state = resume();
    if (state === null) {
      start(daily ? levelOf(game, daily.level) : readLastLevel(game));
    } else {
      show(state);
    }
  });

  useEffect(() => {
    const discarded = discardCount(game, isDaily);
    if (openedAt.current !== discarded) {
      openedAt.current = discarded;
      open();
    }
  }, [game, isDaily]);
}
