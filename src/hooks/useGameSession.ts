"use client";

import { useEffect, useState } from "react";

import { useGameRecords } from "@/hooks/useGameRecords";
import { useHistory } from "@/hooks/useHistory";
import { useStopwatch } from "@/hooks/useStopwatch";
import { gameByKey } from "@/lib/games/catalog";
import { wholeMinutes } from "@/lib/timer";
import type { GameKey, GameLevel, GameResults } from "@/types/games";

/** Lets the last move be seen before the finish screen replaces the board. */
const FINISH_DELAY_MS = 700;

interface Finish<Key extends GameKey> {
  result: GameResults[Key];
  isNewBest: boolean;
}

/** The clock, best results and finish of one game, shared by every game. */
export function useGameSession<Key extends GameKey>(game: Key) {
  const { records, addResult } = useGameRecords();
  const { addEntry } = useHistory();
  const stopwatch = useStopwatch();
  const [finish, setFinish] = useState<Finish<Key> | null>(null);
  const [finishShown, setFinishShown] = useState(false);

  useEffect(() => {
    if (finish === null) {
      return undefined;
    }
    const timer = window.setTimeout(
      () => setFinishShown(true),
      FINISH_DELAY_MS,
    );
    return () => window.clearTimeout(timer);
  }, [finish]);

  /** Clears the clock and the finish for a new round. */
  function reset() {
    stopwatch.reset();
    setFinish(null);
    setFinishShown(false);
  }

  /**
   * Stops the clock, records the game in history, which counts for the streak,
   * and saves the result if it is a new best.
   */
  function complete(
    level: GameLevel<Key>,
    resultFor: (timeMs: number) => GameResults[Key],
  ) {
    const result = resultFor(stopwatch.stop());
    addEntry({
      activityId: gameByKey(game).id,
      minutesSpent: wholeMinutes(result.timeMs),
      finishedEarly: false,
      play: { game, level, result },
    });
    setFinish({ result, isNewBest: addResult(game, level, result) });
  }

  return {
    bests: records[game],
    elapsedMs: stopwatch.elapsedMs,
    /** Does nothing when the clock is already running. */
    startClock: stopwatch.start,
    reset,
    complete,
    /** Set a moment after `complete`, when the finish screen should show. */
    finish: finishShown ? finish : null,
  };
}
