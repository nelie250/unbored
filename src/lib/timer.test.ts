import { describe, expect, it } from "vitest";

import {
  MINUTE_MS,
  wholeMinutes,
  addTime,
  createTimer,
  elapsedMsAt,
  formatIsoDuration,
  formatSpokenTime,
  formatTime,
  isTimerFinished,
  isTimerRunning,
  pauseTimer,
  remainingMs,
  resumeTimer,
} from "@/lib/timer";

const T0 = 1_000_000;
const FIVE_MINUTES = 5 * MINUTE_MS;

describe("wholeMinutes", () => {
  it("rounds to the nearest minute, but never below one", () => {
    expect(wholeMinutes(0)).toBe(1);
    expect(wholeMinutes(1.4 * MINUTE_MS)).toBe(1);
    expect(wholeMinutes(1.5 * MINUTE_MS)).toBe(2);
  });
});

describe("timer math", () => {
  it("starts running with the full duration remaining", () => {
    const timer = createTimer(FIVE_MINUTES, T0);

    expect(isTimerRunning(timer)).toBe(true);
    expect(isTimerFinished(timer, T0)).toBe(false);
    expect(elapsedMsAt(timer, T0)).toBe(0);
    expect(remainingMs(timer, T0)).toBe(FIVE_MINUTES);
  });

  it("counts down using the timestamp, not tick counts", () => {
    const timer = createTimer(FIVE_MINUTES, T0);

    expect(remainingMs(timer, T0 + 1000)).toBe(FIVE_MINUTES - 1000);
    // A jump of 30 seconds after sleep is reflected in one go.
    expect(remainingMs(timer, T0 + 31_000)).toBe(FIVE_MINUTES - 31_000);
  });

  it("never returns negative elapsed or remaining time", () => {
    const timer = createTimer(FIVE_MINUTES, T0);

    expect(remainingMs(timer, T0 + FIVE_MINUTES)).toBe(0);
    expect(remainingMs(timer, T0 + FIVE_MINUTES + 60_000)).toBe(0);
    expect(elapsedMsAt(timer, T0 + FIVE_MINUTES + 60_000)).toBe(FIVE_MINUTES);
    expect(isTimerFinished(timer, T0 + FIVE_MINUTES + 60_000)).toBe(true);
    // A clock that jumps backwards never produces negative elapsed time.
    expect(elapsedMsAt(timer, T0 - 10_000)).toBe(0);
    expect(remainingMs(timer, T0 - 10_000)).toBe(FIVE_MINUTES);
  });

  it("pauses and freezes the remaining time", () => {
    const timer = createTimer(FIVE_MINUTES, T0);
    const paused = pauseTimer(timer, T0 + 60_000);

    expect(isTimerRunning(paused)).toBe(false);
    expect(remainingMs(paused, T0 + 60_000)).toBe(FIVE_MINUTES - 60_000);
    expect(remainingMs(paused, T0 + 10 * MINUTE_MS)).toBe(
      FIVE_MINUTES - 60_000,
    );
    // Pausing again changes nothing.
    expect(pauseTimer(paused, T0 + 20 * MINUTE_MS)).toBe(paused);
  });

  it("resumes from the paused remaining time", () => {
    const paused = pauseTimer(createTimer(FIVE_MINUTES, T0), T0 + 60_000);
    const resumed = resumeTimer(paused, T0 + 10 * MINUTE_MS);

    expect(isTimerRunning(resumed)).toBe(true);
    expect(remainingMs(resumed, T0 + 10 * MINUTE_MS)).toBe(
      FIVE_MINUTES - 60_000,
    );
    expect(remainingMs(resumed, T0 + 10 * MINUTE_MS + 30_000)).toBe(
      FIVE_MINUTES - 90_000,
    );
    // Resuming an already running timer changes nothing.
    expect(resumeTimer(resumed, T0 + 11 * MINUTE_MS)).toBe(resumed);
  });

  it("does not resume a finished timer", () => {
    const paused = pauseTimer(createTimer(FIVE_MINUTES, T0), T0 + FIVE_MINUTES);

    expect(remainingMs(paused, T0 + FIVE_MINUTES)).toBe(0);
    expect(resumeTimer(paused, T0 + FIVE_MINUTES + 1000)).toBe(paused);
    expect(isTimerRunning(resumeTimer(paused, T0 + FIVE_MINUTES + 1000))).toBe(
      false,
    );
  });

  it("adds time while running without changing the start timestamp", () => {
    const timer = createTimer(FIVE_MINUTES, T0);
    const extended = addTime(timer, FIVE_MINUTES, T0 + 60_000);

    expect(extended.startedAt).toBe(T0);
    expect(extended.durationMs).toBe(2 * FIVE_MINUTES);
    expect(remainingMs(extended, T0 + 60_000)).toBe(2 * FIVE_MINUTES - 60_000);
    expect(remainingMs(extended, T0 + FIVE_MINUTES)).toBe(FIVE_MINUTES);
  });

  it("adds time while paused and stays paused", () => {
    const paused = pauseTimer(createTimer(FIVE_MINUTES, T0), T0 + 60_000);
    const extended = addTime(paused, FIVE_MINUTES, T0 + 5 * MINUTE_MS);

    expect(isTimerRunning(extended)).toBe(false);
    expect(remainingMs(extended, T0 + 20 * MINUTE_MS)).toBe(
      2 * FIVE_MINUTES - 60_000,
    );
  });

  it("restarts the added time from now when the timer already finished", () => {
    const timer = createTimer(FIVE_MINUTES, T0);
    const late = T0 + 60 * MINUTE_MS;
    const extended = addTime(timer, FIVE_MINUTES, late);

    expect(isTimerRunning(extended)).toBe(true);
    expect(remainingMs(extended, late)).toBe(FIVE_MINUTES);
    expect(remainingMs(extended, late + 1000)).toBe(FIVE_MINUTES - 1000);
  });

  it("ignores zero, negative or non-finite added time", () => {
    const timer = createTimer(FIVE_MINUTES, T0);

    expect(addTime(timer, 0, T0)).toBe(timer);
    expect(addTime(timer, -1000, T0)).toBe(timer);
    expect(addTime(timer, Number.NaN, T0)).toBe(timer);
  });

  it("does not change the input state", () => {
    const timer = createTimer(FIVE_MINUTES, T0);
    const before = { ...timer };

    pauseTimer(timer, T0 + 1000);
    addTime(timer, FIVE_MINUTES, T0 + 1000);

    expect(timer).toEqual(before);
  });
});

describe("formatTime", () => {
  it("formats milliseconds as mm:ss, rounding partial seconds up", () => {
    expect(formatTime(0)).toBe("00:00");
    expect(formatTime(1)).toBe("00:01");
    expect(formatTime(1000)).toBe("00:01");
    expect(formatTime(59_000)).toBe("00:59");
    expect(formatTime(60_000)).toBe("01:00");
    expect(formatTime(12 * MINUTE_MS + 34_000)).toBe("12:34");
    expect(formatTime(2 * 60 * MINUTE_MS)).toBe("120:00");
  });

  it("never shows negative time", () => {
    expect(formatTime(-5000)).toBe("00:00");
  });
});

describe("formatSpokenTime", () => {
  it("writes readable durations for labels", () => {
    expect(formatSpokenTime(FIVE_MINUTES)).toBe("5 minutes");
    expect(formatSpokenTime(MINUTE_MS)).toBe("1 minute");
    expect(formatSpokenTime(12 * MINUTE_MS + 34_000)).toBe(
      "12 minutes 34 seconds",
    );
    expect(formatSpokenTime(MINUTE_MS + 1000)).toBe("1 minute 1 second");
    expect(formatSpokenTime(45_000)).toBe("45 seconds");
    expect(formatSpokenTime(0)).toBe("0 seconds");
  });
});

describe("formatIsoDuration", () => {
  it("formats a duration for the time element dateTime attribute", () => {
    expect(formatIsoDuration(FIVE_MINUTES)).toBe("PT5M0S");
    expect(formatIsoDuration(12 * MINUTE_MS + 34_000)).toBe("PT12M34S");
    expect(formatIsoDuration(500)).toBe("PT0M1S");
    expect(formatIsoDuration(0)).toBe("PT0M0S");
  });
});
