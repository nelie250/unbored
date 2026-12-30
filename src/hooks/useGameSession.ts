"use client";

import { useEffect, useRef, useState } from "react";

import { useDailyPuzzle } from "@/hooks/useDailyPuzzle";
import { useDailyRecords } from "@/hooks/useDailyRecords";
import { useGameRecords } from "@/hooks/useGameRecords";
import { useHistory } from "@/hooks/useHistory";
import { useStopwatch } from "@/hooks/useStopwatch";
import { gameByKey } from "@/lib/games/catalog";
import { seededRandom } from "@/lib/games/random";
import { isFinished } from "@/lib/games/records";
import type { RandomSource } from "@/lib/games/shuffle";
import { wholeMinutes } from "@/lib/timer";
import type { GameKey, GameLevel, GameResults } from "@/types/games";

/** Lets the last move be seen before the finish screen replaces the board. */
const FINISH_DELAY_MS = 700;

interface Finish<Key extends GameKey> {
  result: GameResults[Key];
  isNewBest: boolean;
}

/**
 * The clock, random source, best results and finish of one game, shared by
 * every game. As the daily puzzle, the date decides the random numbers.
 */
export function useGameSession<Key extends GameKey>(game: Key) {
  const { records, addResult } = useGameRecords();
  const { addEntry } = useHistory();
  const daily = useDailyPuzzle();
  const { addDay } = useDailyRecords();
  const source = useRef<RandomSource>(Math.random);
  const stopwatch = useStopwatch();
  const [finish, setFinish] = useState<Finish<Key> | null>(null);
  const [finishShown, setFinishShown] = useState(false);
  const [inProgress, setInProgress] = useState(false);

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

  /**
   * Clears the clock and the finish for a new round, and goes back to the top of
   * the page, where the board is. Call it before making the
   * game, because the daily puzzle starts its random numbers again here.
   */
  function reset() {
    source.current = daily ? seededRandom(daily.dayKey) : Math.random;
    stopwatch.reset();
    setInProgress(false);
    setFinish(null);
    setFinishShown(false);
    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }

  /**
   * Call it with every move: the first one starts the clock. Until then, a
   * daily puzzle also makes way for the next day's.
   */
  function startClock() {
    daily?.onStart();
    stopwatch.start();
    setInProgress(true);
  }

  /**
   * Stops the clock, records the game in history, which counts for the streak,
   * and saves the result if it is a new best. The daily puzzle is filed under
   * its day instead: everyone gets the same one, and it can be started again.
   * A round of words with too few solved ends here without being saved.
   */
  function complete(
    level: GameLevel<Key>,
    resultFor: (timeMs: number) => GameResults[Key],
  ) {
    const result = resultFor(stopwatch.stop());
    setInProgress(false);
    if (!isFinished(result)) {
      setFinish({ result, isNewBest: false });
      return;
    }
    const play = { game, level, result };
    addEntry({
      activityId: gameByKey(game).id,
      minutesSpent: wholeMinutes(result.timeMs),
      finishedEarly: false,
      play,
    });
    if (daily) {
      addDay(daily.dayKey, play);
      setFinish({ result, isNewBest: false });
    } else {
      setFinish({ result, isNewBest: addResult(game, level, result) });
    }
  }

  return {
    bests: records[game],
    /** Whether a move has been made in a game that has not ended. */
    inProgress,
    /** Use this instead of Math.random for everything that makes the puzzle. */
    random: () => source.current(),
    elapsedMs: stopwatch.elapsedMs,
    startClock,
    reset,
    complete,
    /** Set a moment after `complete`, when the finish screen should show. */
    finish: finishShown ? finish : null,
  };
}
