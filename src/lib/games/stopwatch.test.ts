import { describe, expect, it } from "vitest";

import {
  NEW_STOPWATCH,
  elapsedAt,
  formatClock,
  holdStopwatch,
  releaseStopwatch,
  startStopwatch,
  stopStopwatch,
} from "@/lib/games/stopwatch";

describe("stopwatch", () => {
  it("counts from start to stop", () => {
    const running = startStopwatch(NEW_STOPWATCH, 1000);
    expect(elapsedAt(running, 3500)).toBe(2500);
    expect(startStopwatch(running, 2000)).toBe(running);

    const stopped = stopStopwatch(running, 4000);
    expect(elapsedAt(stopped, 99_000)).toBe(3000);
  });

  it("does not count time while held", () => {
    const running = startStopwatch(NEW_STOPWATCH, 0);
    const held = holdStopwatch(running, 5000);
    expect(elapsedAt(held, 60_000)).toBe(5000);
    expect(elapsedAt(releaseStopwatch(held, 60_000), 61_000)).toBe(6000);
  });

  it("does not start a watch that was not running", () => {
    expect(holdStopwatch(NEW_STOPWATCH, 10)).toBe(NEW_STOPWATCH);
    expect(releaseStopwatch(NEW_STOPWATCH, 10)).toBe(NEW_STOPWATCH);
    const stopped = stopStopwatch(startStopwatch(NEW_STOPWATCH, 0), 10);
    expect(releaseStopwatch(stopped, 20)).toBe(stopped);
  });

  it("formats minutes and seconds", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(9_999)).toBe("0:09");
    expect(formatClock(102_000)).toBe("1:42");
    expect(formatClock(-5)).toBe("0:00");
  });
});
