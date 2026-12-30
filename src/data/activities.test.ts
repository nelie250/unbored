import { describe, expect, it } from "vitest";

import { activities } from "@/data/activities";
import { GAMES } from "@/lib/games/catalog";
import {
  BUDGETS,
  CATEGORIES,
  ENERGIES,
  MOODS,
  PLACES,
  SOCIALS,
  TIME_SLOTS,
  type Activity,
} from "@/types/activity";

const MIN_ACTIVITY_COUNT = 136;
const MIN_PER_MOOD = 15;
const MIN_PER_CATEGORY = 12;
const MIN_PER_TIME_SLOT = 10;
/** Share of meaningful words two titles may have in common. */
const MAX_TITLE_SIMILARITY = 0.5;
const KEBAB_CASE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_TITLE_LENGTH = 60;
const MIN_STEPS = 2;
const MAX_STEPS = 4;
/** Steps must be shorter than this many characters. */
const STEP_LENGTH_LIMIT = 80;

/**
 * Saved items and history store these ids, so they must never be renamed or
 * removed.
 */
const ORIGINAL_IDS = [
  "sketch-object-closest",
  "write-six-word-story",
  "fold-paper-airplane",
  "make-magazine-collage",
  "invent-a-new-sandwich",
  "learn-five-words-new-language",
  "lookup-how-something-works",
  "try-a-brain-teaser",
  "read-about-a-new-topic",
  "stretch-for-five-minutes",
  "take-a-brisk-walk-around-the-block",
  "five-minute-dance-break",
  "longer-walk-or-bike-ride",
  "text-someone-you-miss",
  "call-a-family-member",
  "ask-someone-about-their-day",
  "invite-a-friend-for-a-walk",
  "find-a-local-club-or-group",
  "walk-down-a-new-street",
  "find-a-free-local-event",
  "photograph-five-textures",
  "visit-a-park-or-library",
  "take-five-slow-breaths",
  "sit-with-a-warm-drink",
  "listen-to-an-album",
  "watch-the-sky-for-five-minutes",
  "offer-a-neighbour-a-hand",
  "write-a-thank-you-note",
  "set-aside-items-to-donate",
  "pick-up-litter-on-a-walk",
];

function includesValue<T extends string>(
  values: readonly T[],
  value: string,
): value is T {
  return (values as readonly string[]).includes(value);
}

function countSentences(text: string): number {
  return text
    .split(/[.!?]+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0).length;
}

const FILLER_WORDS = new Set(
  "a an and at for from in into is it of on one or some someone the to with you your".split(
    " ",
  ),
);

/** Lowercases, drops punctuation and filler words, and trims plural endings. */
function titleWords(title: string): Set<string> {
  const words = title
    .toLowerCase()
    .replace(/['’]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 0 && !FILLER_WORDS.has(word))
    .map((word) => (word.length > 3 ? word.replace(/s$/, "") : word));
  return new Set(words);
}

/** Shared words divided by all words: 0 is unrelated, 1 is the same title. */
function titleSimilarity(a: string, b: string): number {
  const wordsA = titleWords(a);
  const wordsB = titleWords(b);
  const all = new Set([...wordsA, ...wordsB]);
  const shared = [...wordsA].filter((word) => wordsB.has(word));
  return all.size === 0 ? 1 : shared.length / all.size;
}

/** Returns the values used by fewer than `minimum` activities. */
function underused<T>(
  values: readonly T[],
  minimum: number,
  uses: (activity: Activity, value: T) => boolean,
): string[] {
  return values
    .map((value) => ({
      value,
      count: activities.filter((activity) => uses(activity, value)).length,
    }))
    .filter(({ count }) => count < minimum)
    .map(({ value, count }) => `${value}: ${count}`);
}

/** Returns a list of human-readable problems; an empty list means valid. */
function validateActivity(activity: Activity): string[] {
  const problems: string[] = [];

  if (typeof activity.id !== "string" || !KEBAB_CASE.test(activity.id)) {
    problems.push(`id "${activity.id}" is not kebab-case`);
  }

  if (
    typeof activity.title !== "string" ||
    activity.title.trim().length === 0
  ) {
    problems.push("title is empty");
  } else if (activity.title.length > MAX_TITLE_LENGTH) {
    problems.push(
      `title is longer than ${MAX_TITLE_LENGTH} characters (${activity.title.length})`,
    );
  }

  if (
    typeof activity.description !== "string" ||
    activity.description.trim().length < 20
  ) {
    problems.push("description is missing or too short");
  } else {
    const sentences = countSentences(activity.description);
    if (sentences < 1 || sentences > 2) {
      problems.push(
        `description should be one or two sentences (got ${sentences})`,
      );
    }
  }

  if (!includesValue(CATEGORIES, activity.category)) {
    problems.push(`category "${activity.category}" is not allowed`);
  }

  if (!Array.isArray(activity.moods) || activity.moods.length === 0) {
    problems.push("moods must be a non-empty list");
  } else {
    for (const mood of activity.moods) {
      if (!includesValue(MOODS, mood)) {
        problems.push(`mood "${mood}" is not allowed`);
      }
    }
    if (new Set(activity.moods).size !== activity.moods.length) {
      problems.push("moods contains duplicates");
    }
  }

  if (!(TIME_SLOTS as readonly number[]).includes(activity.minutes)) {
    problems.push(
      `minutes ${activity.minutes} is not one of ${TIME_SLOTS.join(", ")}`,
    );
  }

  if (!includesValue(SOCIALS, activity.social)) {
    problems.push(`social "${activity.social}" is not allowed`);
  }

  if (!includesValue(BUDGETS, activity.budget)) {
    problems.push(`budget "${activity.budget}" is not allowed`);
  }

  if (!includesValue(PLACES, activity.place)) {
    problems.push(`place "${activity.place}" is not allowed`);
  }

  if (!includesValue(ENERGIES, activity.energy)) {
    problems.push(`energy "${activity.energy}" is not allowed`);
  }

  if (
    !Array.isArray(activity.steps) ||
    activity.steps.length < MIN_STEPS ||
    activity.steps.length > MAX_STEPS
  ) {
    problems.push(`steps must list ${MIN_STEPS} to ${MAX_STEPS} items`);
  } else {
    for (const step of activity.steps) {
      if (step.trim().length === 0) {
        problems.push("a step is empty");
      } else if (step.length >= STEP_LENGTH_LIMIT) {
        problems.push(`step is too long (${step.length}): "${step}"`);
      }
    }
    if (new Set(activity.steps).size !== activity.steps.length) {
      problems.push("steps contains duplicates");
    }
  }

  if (activity.tip !== undefined && activity.tip.trim().length === 0) {
    problems.push("tip is empty; leave it out instead");
  }

  if (activity.tipIsSafety && activity.tip === undefined) {
    problems.push("tipIsSafety is set but there is no tip");
  }

  return problems;
}

describe("activities", () => {
  it(`contains at least ${MIN_ACTIVITY_COUNT} activities`, () => {
    expect(activities.length).toBeGreaterThanOrEqual(MIN_ACTIVITY_COUNT);
  });

  it("has unique ids", () => {
    const ids = activities.map((activity) => activity.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("keeps all 30 original ids", () => {
    const ids = new Set(activities.map((activity) => activity.id));
    expect(ORIGINAL_IDS).toHaveLength(30);
    expect(ORIGINAL_IDS.filter((id) => !ids.has(id))).toEqual([]);
  });

  it("has unique titles", () => {
    const titles = activities.map((activity) => activity.title.toLowerCase());
    expect(new Set(titles).size).toBe(titles.length);
  });

  it("every activity is valid", () => {
    const invalid = activities
      .map((activity) => ({
        id: activity.id,
        problems: validateActivity(activity),
      }))
      .filter((result) => result.problems.length > 0);

    expect(invalid).toEqual([]);
  });

  it("has no two titles that are too similar", () => {
    const similar = activities.flatMap((first, index) =>
      activities
        .slice(index + 1)
        .filter(
          (second) =>
            titleSimilarity(first.title, second.title) >= MAX_TITLE_SIMILARITY,
        )
        .map((second) => `${first.title} / ${second.title}`),
    );
    expect(similar).toEqual([]);
  });

  it("spots near-duplicate titles", () => {
    expect(
      titleSimilarity("Call a family member", "Call your family members!"),
    ).toBe(1);
    expect(titleSimilarity("Build a blanket fort", "Text a friend")).toBe(0);
  });

  it(`has at least ${MIN_PER_CATEGORY} activities per category`, () => {
    expect(
      underused(
        CATEGORIES,
        MIN_PER_CATEGORY,
        (a, value) => a.category === value,
      ),
    ).toEqual([]);
  });

  it(`has at least ${MIN_PER_MOOD} activities per mood`, () => {
    expect(
      underused(MOODS, MIN_PER_MOOD, (a, value) => a.moods.includes(value)),
    ).toEqual([]);
  });

  // Exact durations, which is stricter than "fits within the slot".
  it(`has at least ${MIN_PER_TIME_SLOT} activities per time slot`, () => {
    expect(
      underused(
        TIME_SLOTS,
        MIN_PER_TIME_SLOT,
        (a, value) => a.minutes === value,
      ),
    ).toEqual([]);
  });

  it("uses every place and energy level", () => {
    expect(underused(PLACES, 1, (a, value) => a.place === value)).toEqual([]);
    expect(underused(ENERGIES, 1, (a, value) => a.energy === value)).toEqual(
      [],
    );
  });

  it("offers every playable game, and no other", () => {
    const offered = activities.flatMap(({ play }) => (play ? [play] : []));
    const playable = GAMES.filter((game) => game.playable);
    expect(new Set(offered)).toEqual(new Set(playable.map((game) => game.id)));
  });

  it("is mostly free", () => {
    const free = activities.filter((activity) => activity.budget === "free");
    expect(free.length * 2).toBeGreaterThan(activities.length);
  });

  it("keeps tired activities restful", () => {
    const tired = activities.filter((a) => a.moods.includes("tired"));
    const low = tired.filter((a) => a.energy === "low");
    expect(tired.filter((a) => a.energy === "high").map((a) => a.id)).toEqual(
      [],
    );
    expect(low.length * 2).toBeGreaterThan(tired.length);
  });

  it("prefers connect activities for the lonely mood", () => {
    const lonely = activities.filter((activity) =>
      activity.moods.includes("lonely"),
    );
    const connect = lonely.filter(
      (activity) => activity.category === "connect",
    );

    expect(lonely.length).toBeGreaterThan(0);
    expect(connect.length * 2).toBeGreaterThan(lonely.length);
  });
});
