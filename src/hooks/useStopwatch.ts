"use client";

import { useEffect, useState } from "react";

import {
  NEW_STOPWATCH,
  elapsedAt,
  holdStopwatch,
  releaseStopwatch,
  startStopwatch,
  stopStopwatch,
} from "@/lib/games/stopwatch";

const TICK_MS = 250;

/** Counts up while playing, and waits while the page is hidden. */
export function useStopwatch() {
  const [watch, setWatch] = useState(NEW_STOPWATCH);
  const [now, setNow] = useState(0);
  const running = watch.startedAt !== null;

  useEffect(() => {
    if (!running) {
      return undefined;
    }
    const interval = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(interval);
  }, [running]);

  useEffect(() => {
    function sync() {
      const time = Date.now();
      setNow(time);
      setWatch((current) =>
        document.hidden
          ? holdStopwatch(current, time)
          : releaseStopwatch(current, time),
      );
    }
    // Next.js keeps a page you leave in memory and runs its effects again when
    // you return, so leaving holds the time and coming back continues it.
    const resume = window.setTimeout(sync, 0);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearTimeout(resume);
      document.removeEventListener("visibilitychange", sync);
      setWatch((current) => holdStopwatch(current, Date.now()));
    };
  }, []);

  function start() {
    const time = Date.now();
    setNow(time);
    setWatch((current) => startStopwatch(current, time));
  }

  /** Stops the watch and returns the final time. */
  function stop(): number {
    const stopped = stopStopwatch(watch, Date.now());
    setWatch(stopped);
    return stopped.elapsedMs;
  }

  /** Sets the time, and waits there until the next start. */
  function reset(elapsedMs = 0) {
    setWatch({ ...NEW_STOPWATCH, elapsedMs });
  }

  /** The time right now, which can be a moment after the time shown. */
  function read(): number {
    return elapsedAt(watch, Date.now());
  }

  return { elapsedMs: elapsedAt(watch, now), start, stop, reset, read };
}
