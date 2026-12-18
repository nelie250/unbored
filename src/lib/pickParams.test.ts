import { describe, expect, it } from "vitest";

import type { PickerFilters } from "@/lib/picker";
import {
  filtersToQueryString,
  parsePickFilters,
  pickHref,
} from "@/lib/pickParams";

describe("parsePickFilters", () => {
  it("returns no filters for empty params", () => {
    expect(parsePickFilters(new URLSearchParams())).toEqual({});
    expect(parsePickFilters({})).toEqual({});
  });

  it("reads every valid answer from URLSearchParams", () => {
    const params = new URLSearchParams(
      "mood=tired&time=15&social=with-people&budget=free",
    );

    expect(parsePickFilters(params)).toEqual({
      mood: "tired",
      time: 15,
      social: "with-people",
      budget: "free",
    });
  });

  it("reads answers from a Next.js style searchParams object", () => {
    expect(
      parsePickFilters({
        mood: "lonely",
        time: "60",
        social: "either",
        budget: "low",
      }),
    ).toEqual({
      mood: "lonely",
      time: 60,
      social: "either",
      budget: "low",
    });
  });

  it("uses the first value when a key is repeated", () => {
    expect(
      parsePickFilters(new URLSearchParams("mood=bored&mood=tired")),
    ).toEqual({ mood: "bored" });
    expect(parsePickFilters({ mood: ["bored", "tired"] })).toEqual({
      mood: "bored",
    });
  });

  it("ignores invalid values for every filter", () => {
    const params = new URLSearchParams(
      "mood=sleepy&time=10&social=aliens&budget=expensive",
    );

    expect(parsePickFilters(params)).toEqual({});
  });

  it("ignores values that only look like allowed ones", () => {
    const params = new URLSearchParams(
      "mood=Bored&time=15.0&social=with people&budget=FREE",
    );

    expect(parsePickFilters(params)).toEqual({});
    expect(parsePickFilters({ time: "015" })).toEqual({});
    expect(parsePickFilters({ time: " 15" })).toEqual({});
    expect(parsePickFilters({ mood: "" })).toEqual({});
  });

  it("keeps valid answers and drops invalid ones", () => {
    const params = new URLSearchParams(
      "mood=sleepy&time=30&social=nope&budget=free&unrelated=1",
    );

    expect(parsePickFilters(params)).toEqual({ time: 30, budget: "free" });
  });

  it("accepts every allowed value of each filter", () => {
    expect(parsePickFilters({ mood: "adventurous" })).toEqual({
      mood: "adventurous",
    });
    expect(parsePickFilters({ mood: "motivated" })).toEqual({
      mood: "motivated",
    });

    for (const time of ["5", "15", "30", "60", "120"]) {
      expect(parsePickFilters({ time })).toEqual({ time: Number(time) });
    }

    expect(parsePickFilters({ social: "alone" })).toEqual({
      social: "alone",
    });
    expect(parsePickFilters({ social: "with-people" })).toEqual({
      social: "with-people",
    });
    expect(parsePickFilters({ budget: "low" })).toEqual({ budget: "low" });
  });
});

describe("filtersToQueryString", () => {
  it("returns an empty string for no filters", () => {
    expect(filtersToQueryString()).toBe("");
    expect(filtersToQueryString({})).toBe("");
  });

  it("writes answers in a canonical order", () => {
    const filters: PickerFilters = {
      budget: "low",
      social: "alone",
      time: 5,
      mood: "bored",
    };

    expect(filtersToQueryString(filters)).toBe(
      "mood=bored&time=5&social=alone&budget=low",
    );
  });

  it("skips answers that were not chosen", () => {
    expect(filtersToQueryString({ mood: "tired", time: undefined })).toBe(
      "mood=tired",
    );
  });

  it("round-trips through parsePickFilters", () => {
    const filters: PickerFilters = {
      mood: "lonely",
      time: 120,
      social: "with-people",
      budget: "free",
    };
    const query = filtersToQueryString(filters);

    expect(parsePickFilters(new URLSearchParams(query))).toEqual(filters);
    expect(
      parsePickFilters(new URLSearchParams(filtersToQueryString({ time: 30 }))),
    ).toEqual({ time: 30 });
  });
});

describe("pickHref", () => {
  it("points at /pick without answers", () => {
    expect(pickHref()).toBe("/pick");
    expect(pickHref({})).toBe("/pick");
  });

  it("puts the answers in the query string", () => {
    expect(pickHref({ mood: "tired", time: 15 })).toBe(
      "/pick?mood=tired&time=15",
    );
  });
});
