import { describe, expect, it } from "vitest";

import { lastSevenDays } from "@/lib/week";

const at = (...date: [number, number, number, number]) => ({
  completedAt: new Date(...date).toISOString(),
});

describe("lastSevenDays", () => {
  it("lists 7 days in order, across a new year, with today at the end", () => {
    const week = lastSevenDays([], "2027-01-02");
    expect(week.map((day) => day.dayKey)).toEqual([
      "2026-12-27",
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
    ]);
    expect(week.map((day) => day.name)).toEqual([
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ]);
    expect(week.map((day) => day.isToday)).toEqual([
      false,
      false,
      false,
      false,
      false,
      false,
      true,
    ]);
    expect(week.every((day) => !day.done)).toBe(true);
  });

  it("marks the local days on which something was finished", () => {
    const week = lastSevenDays(
      [
        at(2026, 11, 24, 23), // a week ago: too old
        at(2026, 11, 25, 0),
        at(2026, 11, 29, 23),
        at(2026, 11, 29, 9),
        at(2026, 11, 31, 1),
        { completedAt: "not a date" },
      ],
      "2026-12-31",
    );
    expect(week.filter((day) => day.done).map((day) => day.dayKey)).toEqual([
      "2026-12-25",
      "2026-12-29",
      "2026-12-31",
    ]);
  });
});
