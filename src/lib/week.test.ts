import { describe, expect, it } from "vitest";

import { weekOf } from "@/lib/week";

const at = (...date: [number, number, number, number]) => ({
  completedAt: new Date(...date).toISOString(),
});

describe("weekOf", () => {
  it("goes from Monday to Sunday, across a new year", () => {
    const week = weekOf([], "2026-12-31");
    expect(week.map((day) => day.dayKey)).toEqual([
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
    ]);
    expect(week[0].name).toBe("Monday");
    expect(week[6].name).toBe("Sunday");
    expect(week.map((day) => day.when)).toEqual([
      "past",
      "past",
      "past",
      "today",
      "future",
      "future",
      "future",
    ]);
    expect(week.every((day) => !day.done)).toBe(true);
  });

  it.each(["2026-12-28", "2027-01-03"])("has %s in the same week", (today) => {
    expect(weekOf([], today)[0].dayKey).toBe("2026-12-28");
    expect(weekOf([], today).filter((day) => day.when === "today")).toEqual([
      expect.objectContaining({ dayKey: today }),
    ]);
  });

  it("marks the local days on which something was finished", () => {
    const week = weekOf(
      [
        at(2026, 11, 27, 23), // last week
        at(2026, 11, 28, 0),
        at(2026, 11, 29, 23),
        at(2026, 11, 29, 9),
        at(2026, 11, 31, 1),
        { completedAt: "not a date" },
      ],
      "2026-12-31",
    );
    expect(week.filter((day) => day.done).map((day) => day.dayKey)).toEqual([
      "2026-12-28",
      "2026-12-29",
      "2026-12-31",
    ]);
  });
});
