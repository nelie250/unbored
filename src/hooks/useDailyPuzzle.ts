"use client";

import { createContext, useContext } from "react";

import type { DailyPuzzle } from "@/types/daily";

export interface DailySession extends DailyPuzzle {
  /** Keeps this day's puzzle on the page, even past midnight. */
  onStart: () => void;
  /** Goes to the new day's puzzle. Only set once there is one. */
  onNewDay?: () => void;
}

/** Set around a game that is played as the daily puzzle. */
export const DailySessionContext = createContext<DailySession | null>(null);

/** The daily puzzle this game is part of, or null in the normal games. */
export function useDailyPuzzle(): DailySession | null {
  return useContext(DailySessionContext);
}
