import { describe, expect, it } from "vitest";

import {
  dayKeyFromNumber,
  dayNumberFromKey,
  formatDayWithWeekday,
  formatLongDay,
  formatShortDay,
  localDayNumber,
  msUntilTomorrow,
  toLocalDayKey,
  weekdayOf,
} from "@/lib/calendar";

describe("local days", () => {
  it("changes the day key exactly at local midnight", () => {
    expect(toLocalDayKey(new Date(2026, 11, 31, 23, 59, 59, 999))).toBe(
      "2026-12-31",
    );
    expect(toLocalDayKey(new Date(2027, 0, 1, 0, 0, 0, 0))).toBe("2027-01-01");
  });

  it("gives a key the same number as its local date", () => {
    for (let day = 1; day <= 366; day += 1) {
      const date = new Date(2028, 0, day, 23, 30);
      expect(dayNumberFromKey(toLocalDayKey(date))).toBe(localDayNumber(date));
    }
  });

  it.each(["", "today", "2026-2-3", "2026-02-30", "2026-13-01", "2026-12-31x"])(
    "has no number for %j",
    (key) => {
      expect(dayNumberFromKey(key)).toBeNull();
    },
  );

  it("counts down to the next local day", () => {
    expect(msUntilTomorrow(new Date(2026, 11, 31, 23, 59, 59, 0))).toBe(1000);
    const midnight = new Date(2027, 0, 1);
    expect(
      toLocalDayKey(new Date(midnight.getTime() + msUntilTomorrow(midnight))),
    ).toBe("2027-01-02");
  });

  it("writes a short day", () => {
    expect(formatShortDay("2026-12-31")).toBe("31 Dec");
    expect(formatShortDay("2026-05-04")).toBe("4 May");
    expect(formatShortDay("soon")).toBe("soon");
  });
});

describe("weekdays and keys", () => {
  it("agrees with the device's calendar on every day of a leap year", () => {
    for (let day = 1; day <= 366; day += 1) {
      const date = new Date(2028, 0, day, 12);
      const number = localDayNumber(date);
      expect(dayKeyFromNumber(number)).toBe(toLocalDayKey(date));
      expect(weekdayOf(number)).toBe(date.getDay());
    }
  });

  it("knows days before 1970", () => {
    expect(weekdayOf(-5)).toBe(new Date(1969, 11, 27).getDay());
  });

  it("writes a day in full", () => {
    expect(formatLongDay("2026-12-31")).toBe("Thursday, 31 December");
    expect(formatLongDay("soon")).toBe("soon");
  });
});

it("names the day in short", () => {
  expect(formatDayWithWeekday("2026-12-31")).toBe("Thu 31 Dec");
  expect(formatDayWithWeekday("soon")).toBe("soon");
});
