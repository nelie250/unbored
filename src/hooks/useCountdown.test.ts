import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { COUNTDOWN_TICK_MS, useCountdown } from "@/hooks/useCountdown";
import { MINUTE_MS } from "@/lib/timer";

const FIVE_MINUTES = 5 * MINUTE_MS;
const START_TIME = new Date("2026-01-01T12:00:00.000Z");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START_TIME);
});

afterEach(() => {
  vi.useRealTimers();
});

function setup(minutes = 5) {
  return renderHook(() => useCountdown({ minutes }));
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

describe("useCountdown", () => {
  it("starts idle with the full duration and no interval", () => {
    const { result } = setup();

    expect(result.current.status).toBe("idle");
    expect(result.current.remainingMs).toBe(FIVE_MINUTES);
    expect(result.current.durationMs).toBe(FIVE_MINUTES);
    expect(result.current.isRunning).toBe(false);
    expect(result.current.isPaused).toBe(false);
    expect(result.current.isFinished).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("starts running and refreshes once a second", () => {
    const { result } = setup();

    act(() => {
      result.current.start();
    });

    expect(result.current.status).toBe("running");
    expect(result.current.isRunning).toBe(true);
    expect(result.current.remainingMs).toBe(FIVE_MINUTES);
    expect(vi.getTimerCount()).toBe(1);

    advance(COUNTDOWN_TICK_MS);
    expect(result.current.remainingMs).toBe(FIVE_MINUTES - 1000);

    advance(59_000);
    expect(result.current.remainingMs).toBe(FIVE_MINUTES - 60_000);
  });

  it("pauses, keeps the remaining time frozen and clears the interval", () => {
    const { result } = setup();

    act(() => {
      result.current.start();
    });
    advance(10_000);

    act(() => {
      result.current.pause();
    });

    expect(result.current.status).toBe("paused");
    expect(result.current.isPaused).toBe(true);
    expect(result.current.remainingMs).toBe(FIVE_MINUTES - 10_000);
    expect(vi.getTimerCount()).toBe(0);

    advance(60_000);
    expect(result.current.remainingMs).toBe(FIVE_MINUTES - 10_000);

    // Pausing again is harmless.
    act(() => {
      result.current.pause();
    });
    expect(result.current.remainingMs).toBe(FIVE_MINUTES - 10_000);
  });

  it("resumes from the paused time and restarts the interval", () => {
    const { result } = setup();

    act(() => {
      result.current.start();
    });
    advance(10_000);
    act(() => {
      result.current.pause();
    });
    advance(60_000);

    act(() => {
      result.current.resume();
    });

    expect(result.current.status).toBe("running");
    expect(result.current.remainingMs).toBe(FIVE_MINUTES - 10_000);
    expect(vi.getTimerCount()).toBe(1);

    advance(5000);
    expect(result.current.remainingMs).toBe(FIVE_MINUTES - 15_000);
  });

  it("adds minutes while running and while paused", () => {
    const { result } = setup();

    act(() => {
      result.current.start();
    });
    advance(10_000);

    act(() => {
      result.current.addMinutes(5);
    });

    expect(result.current.status).toBe("running");
    expect(result.current.durationMs).toBe(2 * FIVE_MINUTES);
    expect(result.current.remainingMs).toBe(2 * FIVE_MINUTES - 10_000);

    act(() => {
      result.current.pause();
    });
    act(() => {
      result.current.addMinutes(5);
    });

    expect(result.current.status).toBe("paused");
    expect(result.current.remainingMs).toBe(3 * FIVE_MINUTES - 10_000);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("finishes at zero, stops the interval and never goes negative", () => {
    const { result } = setup();

    act(() => {
      result.current.start();
    });
    advance(FIVE_MINUTES);

    expect(result.current.status).toBe("finished");
    expect(result.current.isFinished).toBe(true);
    expect(result.current.remainingMs).toBe(0);
    expect(vi.getTimerCount()).toBe(0);

    advance(60_000);
    expect(result.current.remainingMs).toBe(0);
    expect(result.current.status).toBe("finished");
  });

  it("restarts the added time from now after it has finished", () => {
    const { result } = setup();

    act(() => {
      result.current.start();
    });
    advance(FIVE_MINUTES);
    expect(result.current.status).toBe("finished");

    act(() => {
      result.current.addMinutes(5);
    });

    expect(result.current.status).toBe("running");
    expect(result.current.remainingMs).toBe(FIVE_MINUTES);
    expect(vi.getTimerCount()).toBe(1);

    advance(1000);
    expect(result.current.remainingMs).toBe(FIVE_MINUTES - 1000);
  });

  it("catches up from timestamps when a tick was delayed", () => {
    const { result } = setup();

    act(() => {
      result.current.start();
    });

    // The tab was asleep for 30 seconds without any interval ticks firing.
    act(() => {
      vi.setSystemTime(new Date(Date.now() + 30_000));
    });
    expect(result.current.remainingMs).toBe(FIVE_MINUTES);

    advance(1000);
    expect(result.current.remainingMs).toBe(FIVE_MINUTES - 31_000);
  });

  it("stops and returns to idle on reset", () => {
    const { result } = setup();

    act(() => {
      result.current.start();
    });
    advance(5000);

    act(() => {
      result.current.reset();
    });

    expect(result.current.status).toBe("idle");
    expect(result.current.remainingMs).toBe(FIVE_MINUTES);
    expect(result.current.durationMs).toBe(FIVE_MINUTES);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("starts fresh on a second start", () => {
    const { result } = setup();

    act(() => {
      result.current.start();
    });
    advance(FIVE_MINUTES);
    expect(result.current.status).toBe("finished");

    act(() => {
      result.current.start();
    });

    expect(result.current.status).toBe("running");
    expect(result.current.remainingMs).toBe(FIVE_MINUTES);
  });

  it("cleans up its interval on unmount", () => {
    const { result, unmount } = setup();

    act(() => {
      result.current.start();
    });
    expect(vi.getTimerCount()).toBe(1);

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
