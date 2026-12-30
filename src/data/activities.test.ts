import { describe, expect, it } from "vitest";

import { activities } from "@/data/activities";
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

const MIN_ACTIVITY_COUNT = 30;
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

  return problems;
}

describe("starter activities", () => {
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

  it("covers every category", () => {
    const used = new Set(activities.map((activity) => activity.category));
    expect([...CATEGORIES].filter((category) => !used.has(category))).toEqual(
      [],
    );
  });

  it("covers every mood", () => {
    const used = new Set(activities.flatMap((activity) => activity.moods));
    expect([...MOODS].filter((mood) => !used.has(mood))).toEqual([]);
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
