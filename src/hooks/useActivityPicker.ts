"use client";

import { useCallback, useRef, useState } from "react";

import { activities as defaultActivities } from "@/data/activities";
import {
  pickActivity,
  recordRecentPick,
  type PickerFilters,
  type PickResult,
} from "@/lib/picker";
import type { Activity } from "@/types/activity";

export interface UseActivityPickerOptions {
  /** Activities to choose from; defaults to the starter activities. */
  activities?: readonly Activity[];
  /** Random source in [0, 1); defaults to Math.random. */
  random?: () => number;
}

export interface UseActivityPickerResult {
  /** The activity to show, or null before the first pick or after reset. */
  result: PickResult | null;
  /** Picks an activity for the given answers (all optional) and remembers them. */
  pick: (filters?: PickerFilters) => void;
  /** Picks again with the answers from the last `pick` call, avoiding recent picks. */
  pickAnother: () => void;
  /** Shows this activity and remembers it, like one that was picked. */
  show: (activity: Activity) => void;
  /** Hides the current result without forgetting recent picks. */
  reset: () => void;
}

/**
 * Shared "Surprise me" / "Help me pick" state: remembers the last 5 shown
 * activities so the next pick does not repeat them.
 */
export function useActivityPicker(
  options: UseActivityPickerOptions = {},
): UseActivityPickerResult {
  const { activities = defaultActivities, random } = options;
  const [result, setResult] = useState<PickResult | null>(null);
  const recentIdsRef = useRef<string[]>([]);
  const filtersRef = useRef<PickerFilters>({});

  const pick = useCallback(
    (filters: PickerFilters = {}) => {
      filtersRef.current = filters;
      const picked = pickActivity(activities, {
        filters,
        recentIds: recentIdsRef.current,
        random,
      });
      if (picked === null) {
        setResult(null);
        return;
      }
      recentIdsRef.current = recordRecentPick(
        recentIdsRef.current,
        picked.activity.id,
      );
      setResult(picked);
    },
    [activities, random],
  );

  const pickAnother = useCallback(() => {
    pick(filtersRef.current);
  }, [pick]);

  const show = useCallback((activity: Activity) => {
    filtersRef.current = {};
    recentIdsRef.current = recordRecentPick(recentIdsRef.current, activity.id);
    setResult({ activity, relaxed: false });
  }, []);

  const reset = useCallback(() => {
    setResult(null);
  }, []);

  return { result, pick, pickAnother, show, reset };
}
