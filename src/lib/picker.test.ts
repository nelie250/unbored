import { describe, expect, it } from "vitest";

import { activities } from "@/data/activities";
import {
  AVOID_RECENT_COUNT,
  filterActivities,
  pickActivity,
  recordRecentPick,
} from "@/lib/picker";
import type { Activity } from "@/types/activity";

function makeActivity(
  id: string,
  overrides: Partial<Omit<Activity, "id">> = {},
): Activity {
  return {
    id,
    title: "Test activity",
    description: "A small test activity for the picker.",
    category: "relax",
    moods: ["bored"],
    minutes: 15,
    social: "alone",
    budget: "free",
    place: "anywhere",
    energy: "low",
    steps: ["Get ready.", "Begin."],
    ...overrides,
  };
}

function ids(list: readonly Activity[]): string[] {
  return list.map((activity) => activity.id);
}

/** Deterministic random source that always returns the same value. */
function fixedRandom(value: number): () => number {
  return () => value;
}

describe("filterActivities", () => {
  const sample = [
    makeActivity("a-bored-alone-free", {
      moods: ["bored"],
      minutes: 5,
      social: "alone",
      budget: "free",
    }),
    makeActivity("b-tired-either-low", {
      moods: ["tired", "bored"],
      minutes: 30,
      social: "either",
      budget: "low",
    }),
    makeActivity("c-lonely-people-free", {
      moods: ["lonely"],
      minutes: 60,
      social: "with-people",
      budget: "free",
    }),
    makeActivity("d-motivated-alone-free", {
      moods: ["motivated"],
      minutes: 15,
      social: "alone",
      budget: "free",
    }),
  ];

  it("returns every activity when no filters are given", () => {
    expect(filterActivities(sample)).toEqual(sample);
  });

  it("filters by mood", () => {
    expect(ids(filterActivities(sample, { mood: "bored" }))).toEqual([
      "a-bored-alone-free",
      "b-tired-either-low",
    ]);
    expect(ids(filterActivities(sample, { mood: "lonely" }))).toEqual([
      "c-lonely-people-free",
    ]);
  });

  it("filters by available time and keeps activities that fit", () => {
    expect(ids(filterActivities(sample, { time: 5 }))).toEqual([
      "a-bored-alone-free",
    ]);
    expect(ids(filterActivities(sample, { time: 15 }))).toEqual([
      "a-bored-alone-free",
      "d-motivated-alone-free",
    ]);
    expect(ids(filterActivities(sample, { time: 60 }))).toEqual(ids(sample));
  });

  it('treats social "alone" as alone or either', () => {
    expect(ids(filterActivities(sample, { social: "alone" }))).toEqual([
      "a-bored-alone-free",
      "b-tired-either-low",
      "d-motivated-alone-free",
    ]);
  });

  it('treats social "with-people" as with-people or either', () => {
    expect(ids(filterActivities(sample, { social: "with-people" }))).toEqual([
      "b-tired-either-low",
      "c-lonely-people-free",
    ]);
  });

  it('treats social "either" as no preference', () => {
    expect(ids(filterActivities(sample, { social: "either" }))).toEqual(
      ids(sample),
    );
  });

  it('treats budget "free" as free activities only', () => {
    expect(ids(filterActivities(sample, { budget: "free" }))).toEqual([
      "a-bored-alone-free",
      "c-lonely-people-free",
      "d-motivated-alone-free",
    ]);
  });

  it('treats budget "low" as free or low-cost activities', () => {
    expect(ids(filterActivities(sample, { budget: "low" }))).toEqual(
      ids(sample),
    );
  });

  it("filters by place and always accepts anywhere", () => {
    const places = [
      makeActivity("home", { place: "home" }),
      makeActivity("outside", { place: "outside" }),
      makeActivity("anywhere", { place: "anywhere" }),
    ];
    expect(ids(filterActivities(places, { place: "home" }))).toEqual([
      "home",
      "anywhere",
    ]);
    expect(ids(filterActivities(places, { place: "outside" }))).toEqual([
      "outside",
      "anywhere",
    ]);
    expect(ids(filterActivities(places, { place: "anywhere" }))).toEqual(
      ids(places),
    );
  });

  it("treats energy as the most effort wanted", () => {
    const energies = [
      makeActivity("low", { energy: "low" }),
      makeActivity("medium", { energy: "medium" }),
      makeActivity("high", { energy: "high" }),
    ];
    expect(ids(filterActivities(energies, { energy: "low" }))).toEqual(["low"]);
    expect(ids(filterActivities(energies, { energy: "medium" }))).toEqual([
      "low",
      "medium",
    ]);
    expect(ids(filterActivities(energies, { energy: "high" }))).toEqual(
      ids(energies),
    );
  });

  it("combines all filters", () => {
    expect(
      ids(
        filterActivities(sample, {
          mood: "bored",
          time: 5,
          social: "alone",
          budget: "free",
        }),
      ),
    ).toEqual(["a-bored-alone-free"]);
  });

  it("never changes the input list", () => {
    const before = ids(sample);
    filterActivities(sample, { mood: "lonely", time: 5 });
    expect(ids(sample)).toEqual(before);
  });

  it("works with the real activities", () => {
    const lonely = filterActivities(activities, { mood: "lonely" });
    expect(lonely.length).toBeGreaterThan(0);
    expect(lonely.every((activity) => activity.moods.includes("lonely"))).toBe(
      true,
    );
  });
});

describe("pickActivity", () => {
  it("returns null when there are no activities", () => {
    expect(pickActivity([])).toBeNull();
  });

  it("returns an unrelaxed activity that matches the filters", () => {
    const picked = pickActivity(activities, {
      filters: {
        mood: "lonely",
        time: 30,
        social: "with-people",
        budget: "free",
      },
      random: fixedRandom(0),
    });

    expect(picked).not.toBeNull();
    expect(picked?.relaxed).toBe(false);
    expect(picked?.activity.moods).toContain("lonely");
    expect(picked?.activity.minutes).toBeLessThanOrEqual(30);
    expect(["with-people", "either"]).toContain(picked?.activity.social);
    expect(picked?.activity.budget).toBe("free");
  });

  it("uses the random source to choose among fresh candidates", () => {
    const sample = [makeActivity("a"), makeActivity("b"), makeActivity("c")];

    expect(pickActivity(sample, { random: fixedRandom(0) })?.activity.id).toBe(
      "a",
    );
    expect(
      pickActivity(sample, { random: fixedRandom(0.5) })?.activity.id,
    ).toBe("b");
    expect(
      pickActivity(sample, { random: fixedRandom(0.99) })?.activity.id,
    ).toBe("c");
    expect(pickActivity(sample, { random: fixedRandom(1) })?.activity.id).toBe(
      "c",
    );
  });

  it("avoids the last 5 shown activities", () => {
    const sample = [
      makeActivity("a"),
      makeActivity("b"),
      makeActivity("c"),
      makeActivity("d"),
      makeActivity("e"),
      makeActivity("f"),
      makeActivity("g"),
    ];
    const recentIds = ["g", "f", "e", "d", "c"];

    expect(AVOID_RECENT_COUNT).toBe(5);
    // Only "a" and "b" are not recent, so the last candidate is "b".
    expect(
      pickActivity(sample, { recentIds, random: fixedRandom(0) })?.activity.id,
    ).toBe("a");
    expect(
      pickActivity(sample, { recentIds, random: fixedRandom(0.99) })?.activity
        .id,
    ).toBe("b");
  });

  it("only minds the 5 most recent ids, not older ones", () => {
    const sample = [
      makeActivity("a"),
      makeActivity("b"),
      makeActivity("c"),
      makeActivity("d"),
      makeActivity("e"),
      makeActivity("f"),
    ];
    // "a" is the 6th most recent, so it is allowed again.
    const recentIds = ["f", "e", "d", "c", "b", "a"];

    expect(
      pickActivity(sample, { recentIds, random: fixedRandom(0) })?.activity.id,
    ).toBe("a");
  });

  it("avoids recent activities with the real activities", () => {
    const recentIds = activities.slice(0, 5).map((activity) => activity.id);
    const recent = new Set(recentIds);

    for (const randomValue of [0, 0.25, 0.5, 0.75, 0.999]) {
      const picked = pickActivity(activities, {
        recentIds,
        random: fixedRandom(randomValue),
      });
      expect(picked).not.toBeNull();
      expect(picked?.relaxed).toBe(false);
      expect(picked && recent.has(picked.activity.id)).toBe(false);
    }
  });

  it("repeats a recent match instead of relaxing the filters", () => {
    const sample = [
      makeActivity("bored-one", { moods: ["bored"] }),
      makeActivity("tired-one", { moods: ["tired"] }),
    ];

    const picked = pickActivity(sample, {
      filters: { mood: "bored" },
      recentIds: ["bored-one"],
      random: fixedRandom(0),
    });

    expect(picked?.activity.id).toBe("bored-one");
    expect(picked?.relaxed).toBe(false);
  });

  it("relaxes energy first, then place, before the other filters", () => {
    const highEnergy = makeActivity("high-energy", { energy: "high" });
    const outside = makeActivity("outside", { place: "outside" });
    const lowCost = makeActivity("low-cost", { budget: "low" });
    const options = {
      filters: { place: "home", energy: "low", budget: "free" },
      random: fixedRandom(0),
    } as const;

    expect(
      pickActivity([lowCost, outside, highEnergy], options)?.activity.id,
    ).toBe("high-energy");
    const picked = pickActivity([lowCost, outside], options);
    expect(picked?.activity.id).toBe("outside");
    expect(picked?.relaxed).toBe(true);
  });

  it("relaxes the budget first when nothing matches the filters", () => {
    const sample = [
      makeActivity("too-long", {
        moods: ["tired"],
        minutes: 120,
        budget: "free",
      }),
      makeActivity("low-cost", {
        moods: ["tired"],
        minutes: 15,
        budget: "low",
      }),
    ];

    const picked = pickActivity(sample, {
      filters: { mood: "tired", time: 15, social: "alone", budget: "free" },
      random: fixedRandom(0),
    });

    expect(picked?.activity.id).toBe("low-cost");
    expect(picked?.relaxed).toBe(true);
  });

  it("relaxes the social preference next", () => {
    const sample = [
      makeActivity("too-long", { moods: ["tired"], minutes: 120 }),
      makeActivity("with-people", {
        moods: ["tired"],
        minutes: 15,
        social: "with-people",
      }),
    ];

    const picked = pickActivity(sample, {
      filters: { mood: "tired", time: 15, social: "alone", budget: "free" },
      random: fixedRandom(0),
    });

    expect(picked?.activity.id).toBe("with-people");
    expect(picked?.relaxed).toBe(true);
  });

  it("relaxes the time before the mood, keeping the chosen mood", () => {
    const sample = [
      makeActivity("other-mood", {
        moods: ["motivated"],
        minutes: 15,
        social: "alone",
      }),
      makeActivity("too-long", {
        moods: ["tired"],
        minutes: 30,
        social: "alone",
      }),
    ];

    const picked = pickActivity(sample, {
      filters: { mood: "tired", time: 15, social: "alone", budget: "free" },
      random: fixedRandom(0),
    });

    expect(picked?.activity.id).toBe("too-long");
    expect(picked?.relaxed).toBe(true);
  });

  it("relaxes the mood last", () => {
    const sample = [
      makeActivity("other-mood", {
        moods: ["motivated"],
        minutes: 30,
        social: "alone",
      }),
    ];

    const picked = pickActivity(sample, {
      filters: { mood: "tired", time: 15, social: "alone", budget: "free" },
      random: fixedRandom(0),
    });

    expect(picked?.activity.id).toBe("other-mood");
    expect(picked?.relaxed).toBe(true);
  });

  it("prefers the strictest fallback level that has a match", () => {
    const sample = [
      makeActivity("budget-match", { moods: ["tired"], budget: "low" }),
      makeActivity("social-match", {
        moods: ["tired"],
        social: "with-people",
      }),
      makeActivity("time-match", { moods: ["tired"], minutes: 60 }),
      makeActivity("mood-match", { moods: ["motivated"] }),
    ];

    const picked = pickActivity(sample, {
      filters: { mood: "tired", time: 15, social: "alone", budget: "free" },
      random: fixedRandom(0.99),
    });

    expect(picked?.activity.id).toBe("budget-match");
    expect(picked?.relaxed).toBe(true);
  });

  it("keeps the lonely mood for longer with the real activities", () => {
    const picked = pickActivity(activities, {
      filters: { mood: "lonely", time: 5, social: "alone", budget: "free" },
      random: fixedRandom(0),
    });

    expect(picked).not.toBeNull();
    expect(picked?.relaxed).toBe(true);
    expect(picked?.activity.moods).toContain("lonely");
    expect(picked?.activity.category).toBe("connect");
  });

  it("still avoids recent activities at a relaxed level", () => {
    const sample = [
      makeActivity("low-one", { moods: ["tired"], budget: "low" }),
      makeActivity("low-two", { moods: ["tired"], budget: "low" }),
    ];

    const picked = pickActivity(sample, {
      filters: { mood: "tired", time: 15, social: "alone", budget: "free" },
      recentIds: ["low-one"],
      random: fixedRandom(0),
    });

    expect(picked?.activity.id).toBe("low-two");
    expect(picked?.relaxed).toBe(true);
  });

  it("falls back to any activity when no filters can be satisfied", () => {
    const sample = [makeActivity("only-one", { moods: ["tired"] })];

    const picked = pickActivity(sample, {
      filters: { mood: "lonely", time: 5, social: "with-people" },
      random: fixedRandom(0),
    });

    expect(picked?.activity.id).toBe("only-one");
    expect(picked?.relaxed).toBe(true);
  });
});

describe("recordRecentPick", () => {
  it("adds the new id to the front", () => {
    expect(recordRecentPick(["b", "a"], "c")).toEqual(["c", "b", "a"]);
  });

  it("keeps only the 5 most recent ids", () => {
    expect(recordRecentPick(["a", "b", "c", "d", "e"], "f")).toEqual([
      "f",
      "a",
      "b",
      "c",
      "d",
    ]);
    expect(recordRecentPick(["a", "b", "c", "d", "e"], "f")).toHaveLength(
      AVOID_RECENT_COUNT,
    );
  });

  it("moves an already recent id to the front without duplicating it", () => {
    expect(recordRecentPick(["a", "b", "c"], "b")).toEqual(["b", "a", "c"]);
  });

  it("does not change the input list", () => {
    const before = ["a", "b"];
    recordRecentPick(before, "c");
    expect(before).toEqual(["a", "b"]);
  });
});
