"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

import { useDailyPuzzle } from "@/hooks/useDailyPuzzle";
import { useDailyRecords } from "@/hooks/useDailyRecords";
import { useGameRecords } from "@/hooks/useGameRecords";
import { useHistory } from "@/hooks/useHistory";
import { useStopwatch } from "@/hooks/useStopwatch";
import { gameByKey } from "@/lib/games/catalog";
import { seededRandom } from "@/lib/games/random";
import type { CurrentGame, GameStates } from "@/lib/games/current-games";
import { isFinished } from "@/lib/games/records";
import type { RandomSource } from "@/lib/games/shuffle";
import { readCurrentGame, writeCurrentGame } from "@/lib/storage";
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
 * every game. It also keeps the game in storage while it is being played. As the daily puzzle, the date decides the random numbers.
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
  /** What is in storage, apart from the time. */
  const kept = useRef<Pick<CurrentGame<Key>, "state" | "started"> | null>(null);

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

  function keep(state: GameStates[Key], started: boolean, elapsedMs: number) {
    kept.current = { state, started };
    writeCurrentGame(game, daily, { state, started, elapsedMs });
  }

  function forget() {
    kept.current = null;
    writeCurrentGame(game, daily, null);
  }

  const keepTime = useEffectEvent(() => {
    if (kept.current !== null) {
      const { state, started } = kept.current;
      keep(state, started, stopwatch.read());
    }
  });

  // Moves are kept as they are made; the time since the last one is added when
  // the player leaves.
  useEffect(() => {
    const save = () => keepTime();
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", save);
    return () => {
      save();
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", save);
    };
  }, []);

  /**
   * Goes on with the game that was being played before the page was closed, or
   * returns null. The clock waits at its old time for the next move.
   */
  function resume(): GameStates[Key] | null {
    const current = readCurrentGame(game, daily);
    if (current === null) {
      return null;
    }
    const { state, started, elapsedMs } = current;
    kept.current = { state, started };
    stopwatch.reset(elapsedMs);
    setInProgress(started);
    if (started) {
      daily?.onStart();
    }
    return state;
  }

  /**
   * Clears the clock and the finish for a new round, and goes back to the top of
   * the page, where the board is. Call it before making the
   * game, because the daily puzzle starts its random numbers again here.
   * A game in progress is forgotten; a restarted one is kept in its place.
   */
  function reset(restarted?: GameStates[Key]) {
    if (restarted) {
      keep(restarted, false, 0);
    } else {
      forget();
    }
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
   * Call it with the game after every move: it is kept for a next visit, and
   * the first move starts the clock. Until then, a daily puzzle also makes way
   * for the next day's.
   */
  function move(state: GameStates[Key]) {
    keep(state, true, stopwatch.read());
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
    forget();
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
    move,
    resume,
    reset,
    complete,
    /** Set a moment after `complete`, when the finish screen should show. */
    finish: finishShown ? finish : null,
  };
}
