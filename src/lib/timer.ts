/** Milliseconds in one minute. */
export const MINUTE_MS = 60_000;

/** Time spent in whole minutes, for history; anything finished counts as one. */
export function wholeMinutes(ms: number): number {
  return Math.max(1, Math.round(ms / MINUTE_MS));
}

/**
 * A countdown based on timestamps, not on counting interval ticks.
 *
 * While running, time is measured as `elapsedMs + (now - startedAt)`, so it
 * stays accurate when the tab is in the background or the device sleeps.
 */
export interface TimerState {
  /** Total length of the countdown in milliseconds; grows with added time. */
  durationMs: number;
  /** Elapsed milliseconds before the current running stretch. */
  elapsedMs: number;
  /** Timestamp when the current running stretch started; null while paused. */
  startedAt: number | null;
}

function safeNonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

/** Creates a running timer of `durationMs` starting at `now`. */
export function createTimer(durationMs: number, now: number): TimerState {
  return {
    durationMs: safeNonNegative(durationMs),
    elapsedMs: 0,
    startedAt: now,
  };
}

/** Whether the timer is currently running (not paused). */
export function isTimerRunning(state: TimerState): boolean {
  return state.startedAt !== null;
}

/** Elapsed time at `now`, never negative and never more than the duration. */
export function elapsedMsAt(state: TimerState, now: number): number {
  const runningPart =
    state.startedAt === null ? 0 : Math.max(0, now - state.startedAt);
  const elapsed = safeNonNegative(state.elapsedMs) + runningPart;
  return Math.min(state.durationMs, elapsed);
}

/** Remaining time at `now`, never negative. */
export function remainingMs(state: TimerState, now: number): number {
  return Math.max(0, state.durationMs - elapsedMsAt(state, now));
}

/** Whether the countdown has reached zero (or passed it) at `now`. */
export function isTimerFinished(state: TimerState, now: number): boolean {
  return remainingMs(state, now) <= 0;
}

/** Pauses a running timer at `now`; pausing a paused timer does nothing. */
export function pauseTimer(state: TimerState, now: number): TimerState {
  if (state.startedAt === null) {
    return state;
  }
  return {
    ...state,
    elapsedMs: elapsedMsAt(state, now),
    startedAt: null,
  };
}

/**
 * Resumes a paused timer at `now`.
 * Does nothing when already running or when no time is left.
 */
export function resumeTimer(state: TimerState, now: number): TimerState {
  if (state.startedAt !== null) {
    return state;
  }
  if (elapsedMsAt(state, now) >= state.durationMs) {
    return state;
  }
  return {
    ...state,
    startedAt: now,
  };
}

/**
 * Adds `ms` milliseconds to the countdown at `now`.
 *
 * - While running (with time left), the extra time extends the current run.
 * - While paused, the extra time waits until the timer is resumed.
 * - If time already ran out, the extra time starts fresh from `now` so a tab
 *   that slept for a long time still gets the full added minutes.
 */
export function addTime(
  state: TimerState,
  ms: number,
  now: number,
): TimerState {
  if (!Number.isFinite(ms) || ms <= 0) {
    return state;
  }
  const elapsed = elapsedMsAt(state, now);
  const alreadyFinished = elapsed >= state.durationMs;
  if (state.startedAt !== null && alreadyFinished) {
    return {
      ...state,
      durationMs: state.durationMs + ms,
      elapsedMs: state.durationMs,
      startedAt: now,
    };
  }
  return {
    ...state,
    durationMs: state.durationMs + ms,
  };
}

function durationParts(ms: number): { minutes: number; seconds: number } {
  const totalSeconds = Math.ceil(safeNonNegative(ms) / 1000);
  return {
    minutes: Math.floor(totalSeconds / 60),
    seconds: totalSeconds % 60,
  };
}

/** Formats a duration as mm:ss for the visible countdown (e.g. "12:34"). */
export function formatTime(ms: number): string {
  const { minutes, seconds } = durationParts(ms);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** Formats a duration in plain words for screen readers, e.g. "12 minutes 34 seconds". */
export function formatSpokenTime(ms: number): string {
  const { minutes, seconds } = durationParts(ms);
  const parts: string[] = [];
  if (minutes > 0) {
    parts.push(`${minutes} ${minutes === 1 ? "minute" : "minutes"}`);
  }
  if (seconds > 0 || minutes === 0) {
    parts.push(`${seconds} ${seconds === 1 ? "second" : "seconds"}`);
  }
  return parts.join(" ");
}

/** Formats a duration as an ISO 8601 duration for the <time> dateTime value. */
export function formatIsoDuration(ms: number): string {
  const { minutes, seconds } = durationParts(ms);
  return `PT${minutes}M${seconds}S`;
}
