"use client";

import { useCallback, useEffect, useState } from "react";

import {
  MINUTE_MS,
  addTime,
  createTimer,
  pauseTimer,
  remainingMs,
  resumeTimer,
  type TimerState,
} from "@/lib/timer";

/** How often the countdown refreshes while running (about once a second). */
export const COUNTDOWN_TICK_MS = 1000;

export type CountdownStatus = "idle" | "running" | "paused" | "finished";

export interface UseCountdownOptions {
  /** Starting duration in minutes. */
  minutes: number;
}

export interface UseCountdownResult {
  /** Milliseconds left. While idle this is the full starting duration. */
  remainingMs: number;
  /** Total duration including added time, in milliseconds. */
  durationMs: number;
  status: CountdownStatus;
  isRunning: boolean;
  isPaused: boolean;
  isFinished: boolean;
  /** Starts (or restarts) the countdown from the starting minutes. */
  start: () => void;
  /** Freezes the remaining time; does nothing unless running. */
  pause: () => void;
  /** Continues from the paused remaining time. */
  resume: () => void;
  /** Adds minutes to the countdown (works running, paused or finished). */
  addMinutes: (minutes: number) => void;
  /** Stops the countdown and returns to idle. */
  reset: () => void;
}

/**
 * Timestamp-based countdown for React components.
 *
 * Re-renders about once a second while running so the display stays fresh,
 * but every render reads `Date.now()` through the pure timer functions, so it
 * catches up correctly after a background tab or a sleeping phone. The
 * interval is created only while running and is cleared on pause, finish,
 * reset and unmount.
 */
export function useCountdown({
  minutes,
}: UseCountdownOptions): UseCountdownResult {
  const initialMs = Math.max(0, minutes) * MINUTE_MS;
  const [timer, setTimer] = useState<TimerState | null>(null);
  const [now, setNow] = useState<number>(() => Date.now());

  const remaining = timer === null ? initialMs : remainingMs(timer, now);
  const duration = timer === null ? initialMs : timer.durationMs;
  const finished = timer !== null && remaining <= 0;
  const running = timer !== null && timer.startedAt !== null;

  const status: CountdownStatus =
    timer === null
      ? "idle"
      : finished
        ? "finished"
        : running
          ? "running"
          : "paused";

  useEffect(() => {
    if (status !== "running") {
      return undefined;
    }
    const intervalId = window.setInterval(() => {
      setNow(Date.now());
    }, COUNTDOWN_TICK_MS);
    return () => {
      window.clearInterval(intervalId);
    };
  }, [status]);

  const start = useCallback(() => {
    const at = Date.now();
    setTimer(createTimer(minutes * MINUTE_MS, at));
    setNow(at);
  }, [minutes]);

  const pause = useCallback(() => {
    const at = Date.now();
    setTimer((current) =>
      current === null ? current : pauseTimer(current, at),
    );
    setNow(at);
  }, []);

  const resume = useCallback(() => {
    const at = Date.now();
    setTimer((current) =>
      current === null ? current : resumeTimer(current, at),
    );
    setNow(at);
  }, []);

  const addMinutes = useCallback((extraMinutes: number) => {
    const at = Date.now();
    setTimer((current) =>
      current === null
        ? current
        : addTime(current, extraMinutes * MINUTE_MS, at),
    );
    setNow(at);
  }, []);

  const reset = useCallback(() => {
    setTimer(null);
  }, []);

  return {
    remainingMs: remaining,
    durationMs: duration,
    status,
    isRunning: status === "running",
    isPaused: status === "paused",
    isFinished: status === "finished",
    start,
    pause,
    resume,
    addMinutes,
    reset,
  };
}
