import { describe, expect, it } from "vitest";

import { seededRandom } from "@/lib/games/random";

const take = (seed: string, count: number) =>
  Array.from({ length: count }, seededRandom(seed));

describe("seededRandom", () => {
  it("gives the same numbers for the same seed", () => {
    expect(take("2026-12-31", 50)).toEqual(take("2026-12-31", 50));
  });

  it("gives different numbers for seeds that are nearly the same", () => {
    const firsts = Array.from(
      { length: 31 },
      (_, day) => take(`2026-12-${String(day + 1).padStart(2, "0")}`, 1)[0],
    );
    expect(new Set(firsts).size).toBe(31);
  });

  it("stays from 0 up to, not including, 1 and spreads evenly", () => {
    const numbers = take("spread", 10_000);
    const buckets = Array.from({ length: 10 }, () => 0);
    for (const number of numbers) {
      expect(number).toBeGreaterThanOrEqual(0);
      expect(number).toBeLessThan(1);
      buckets[Math.floor(number * 10)] += 1;
    }
    for (const count of buckets) {
      expect(count).toBeGreaterThan(850);
      expect(count).toBeLessThan(1150);
    }
  });
});
