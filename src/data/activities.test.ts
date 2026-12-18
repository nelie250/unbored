import { describe, expect, it } from "vitest";

import { activities } from "@/data/activities";
import {
  BUDGETS,
  CATEGORIES,
  MOODS,
  SOCIALS,
  TIME_SLOTS,
  type Activity,
} from "@/types/activity";

const MIN_ACTIVITY_COUNT = 30;
const KEBAB_CASE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_TITLE_LENGTH = 60;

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
