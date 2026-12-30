/** Counts up from timestamps, so it stays right when intervals are throttled. */
export interface Stopwatch {
  /** Time before the current running stretch. */
  elapsedMs: number;
  /** When the current stretch started; null while stopped. */
  startedAt: number | null;
  /** True when it was running but the player looked away. */
  held: boolean;
}

export const NEW_STOPWATCH: Stopwatch = {
  elapsedMs: 0,
  startedAt: null,
  held: false,
};

export function elapsedAt(watch: Stopwatch, now: number): number {
  return (
    watch.elapsedMs +
    (watch.startedAt === null ? 0 : Math.max(0, now - watch.startedAt))
  );
}

export function startStopwatch(watch: Stopwatch, now: number): Stopwatch {
  return watch.startedAt === null
    ? { ...watch, startedAt: now, held: false }
    : watch;
}

export function stopStopwatch(watch: Stopwatch, now: number): Stopwatch {
  return { elapsedMs: elapsedAt(watch, now), startedAt: null, held: false };
}

/** Pauses a running watch while the page is hidden. */
export function holdStopwatch(watch: Stopwatch, now: number): Stopwatch {
  return watch.startedAt === null
    ? watch
    : { ...stopStopwatch(watch, now), held: true };
}

/** Continues a held watch; one that was never running stays stopped. */
export function releaseStopwatch(watch: Stopwatch, now: number): Stopwatch {
  return watch.held ? startStopwatch(watch, now) : watch;
}

/** Formats elapsed time as "1:42". */
export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${Math.floor(totalSeconds / 60)}:${seconds}`;
}
