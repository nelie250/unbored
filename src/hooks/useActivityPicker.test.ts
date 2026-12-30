import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useActivityPicker } from "@/hooks/useActivityPicker";
import type { Activity } from "@/types/activity";

function makeActivity(
  id: string,
  overrides: Partial<Omit<Activity, "id">> = {},
): Activity {
  return {
    id,
    title: "Test activity",
    description: "A small test activity for the hook.",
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

const sample = [
  makeActivity("bored-a", { moods: ["bored"] }),
  makeActivity("bored-b", { moods: ["bored"] }),
  makeActivity("bored-c", { moods: ["bored"] }),
  makeActivity("tired-a", { moods: ["tired"] }),
  makeActivity("tired-low", { moods: ["tired"], budget: "low" }),
];

function fixedRandom(value: number): () => number {
  return () => value;
}

describe("useActivityPicker", () => {
  it("starts without a result", () => {
    const { result } = renderHook(() =>
      useActivityPicker({ activities: sample, random: fixedRandom(0) }),
    );

    expect(result.current.result).toBeNull();
  });

  it("picks a matching, unrelaxed activity for the given filters", () => {
    const { result } = renderHook(() =>
      useActivityPicker({ activities: sample, random: fixedRandom(0) }),
    );

    act(() => {
      result.current.pick({ mood: "tired", social: "alone", budget: "free" });
    });

    expect(result.current.result?.activity.id).toBe("tired-a");
    expect(result.current.result?.relaxed).toBe(false);
  });

  it("reports when the filters had to be relaxed", () => {
    const { result } = renderHook(() =>
      useActivityPicker({ activities: sample, random: fixedRandom(0) }),
    );

    act(() => {
      result.current.pick({ mood: "lonely" });
    });

    expect(result.current.result).not.toBeNull();
    expect(result.current.result?.relaxed).toBe(true);
  });

  it("keeps the filters for pickAnother and avoids recent picks", () => {
    const { result } = renderHook(() =>
      useActivityPicker({ activities: sample, random: fixedRandom(0) }),
    );

    act(() => {
      result.current.pick({ mood: "bored" });
    });
    const shown = [result.current.result?.activity.id];

    for (let i = 0; i < 2; i += 1) {
      act(() => {
        result.current.pickAnother();
      });
      shown.push(result.current.result?.activity.id);
    }

    expect(shown).toEqual(["bored-a", "bored-b", "bored-c"]);
    expect(
      sample
        .filter((activity) => shown.includes(activity.id))
        .every((activity) => activity.moods.includes("bored")),
    ).toBe(true);
  });

  it("uses the newest filters after a later pick", () => {
    const { result } = renderHook(() =>
      useActivityPicker({ activities: sample, random: fixedRandom(0) }),
    );

    act(() => {
      result.current.pick({ mood: "bored" });
    });
    act(() => {
      result.current.pick({ mood: "tired", budget: "free" });
    });
    act(() => {
      result.current.pickAnother();
    });

    expect(result.current.result?.activity.moods).toContain("tired");
  });

  it("reset hides the result but still avoids repeats afterwards", () => {
    const { result } = renderHook(() =>
      useActivityPicker({ activities: sample, random: fixedRandom(0) }),
    );

    act(() => {
      result.current.pick({ mood: "bored" });
    });
    expect(result.current.result?.activity.id).toBe("bored-a");

    act(() => {
      result.current.reset();
    });
    expect(result.current.result).toBeNull();

    act(() => {
      result.current.pickAnother();
    });
    expect(result.current.result?.activity.id).toBe("bored-b");
  });

  it("returns a null result when there is nothing to pick", () => {
    const { result } = renderHook(() =>
      useActivityPicker({ activities: [], random: fixedRandom(0) }),
    );

    act(() => {
      result.current.pick({ mood: "bored" });
    });

    expect(result.current.result).toBeNull();
  });
});
