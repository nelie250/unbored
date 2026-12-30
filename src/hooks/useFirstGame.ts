"use client";

import { useEffect, useEffectEvent, useRef } from "react";

import { useDailyPuzzle } from "@/hooks/useDailyPuzzle";
import { levelOf } from "@/lib/games/records";
import { readLastLevel } from "@/lib/storage";
import type { GameKey, GameLevel } from "@/types/games";

/**
 * Starts a game as soon as its page opens: at the day's level in the daily
 * puzzle, or else at the level played last. It waits for the page to be ready,
 * because the server knows neither the saved level nor the random numbers.
 */
export function useFirstGame<Key extends GameKey>(
  game: Key,
  start: (level: GameLevel<Key>) => void,
) {
  const daily = useDailyPuzzle();
  // Next.js runs effects again when it shows a kept page; the game that was
  // being played there must stay.
  const pending = useRef(true);

  const open = useEffectEvent(() =>
    start(daily ? levelOf(game, daily.level) : readLastLevel(game)),
  );

  useEffect(() => {
    if (pending.current) {
      pending.current = false;
      open();
    }
  }, []);
}
