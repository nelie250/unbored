import type {
  Activity,
  Budget,
  Energy,
  Mood,
  Place,
  Social,
  TimeSlot,
} from "@/types/activity";

/** How many recently shown activities the picker tries to avoid repeating. */
export const AVOID_RECENT_COUNT = 5;

/** The constraints a user can choose in "Help me pick". Omitted = no preference. */
export interface PickerFilters {
  mood?: Mood;
  /** Minutes available; matches activities that fit within this time. */
  time?: TimeSlot;
  /** "alone" and "with-people" also accept activities marked "either". */
  social?: Social;
  /** "free" matches free activities only; "low" allows free or low-cost. */
  budget?: Budget;
  /** "home" and "outside" also accept activities marked "anywhere". */
  place?: Place;
  /** The most effort wanted: "medium" also accepts "low", "high" accepts all. */
  energy?: Energy;
}

export interface PickOptions {
  filters?: PickerFilters;
  /** Ids of activities shown recently, most recent first. */
  recentIds?: readonly string[];
  /** Random source returning a number in [0, 1); defaults to Math.random. */
  random?: () => number;
}

export interface PickResult {
  activity: Activity;
  /** True when no activity matched every filter and some were dropped. */
  relaxed: boolean;
}

function matchesSocial(activitySocial: Social, wanted: Social): boolean {
  if (wanted === "either") {
    return true;
  }
  return activitySocial === wanted || activitySocial === "either";
}

function matchesPlace(activityPlace: Place, wanted: Place): boolean {
  if (wanted === "anywhere") {
    return true;
  }
  return activityPlace === wanted || activityPlace === "anywhere";
}

const ENERGY_LEVEL: Record<Energy, number> = { low: 0, medium: 1, high: 2 };

/** Pure filter: returns the activities that fit every given preference. */
export function filterActivities(
  activities: readonly Activity[],
  filters: PickerFilters = {},
): Activity[] {
  return activities.filter((activity) => {
    if (filters.mood !== undefined && !activity.moods.includes(filters.mood)) {
      return false;
    }
    if (filters.time !== undefined && activity.minutes > filters.time) {
      return false;
    }
    if (
      filters.social !== undefined &&
      !matchesSocial(activity.social, filters.social)
    ) {
      return false;
    }
    if (filters.budget === "free" && activity.budget !== "free") {
      return false;
    }
    if (
      filters.place !== undefined &&
      !matchesPlace(activity.place, filters.place)
    ) {
      return false;
    }
    if (
      filters.energy !== undefined &&
      ENERGY_LEVEL[activity.energy] > ENERGY_LEVEL[filters.energy]
    ) {
      return false;
    }
    return true;
  });
}

/**
 * Time is relaxed before mood so a chosen mood (for example "lonely", which
 * leans on connect activities) keeps its activities for longer.
 */
const RELAX_ORDER = [
  "energy",
  "place",
  "budget",
  "social",
  "time",
  "mood",
] as const;

/** Filter levels tried in order, from strictest to no filters at all. */
function fallbackLevels(filters: PickerFilters): PickerFilters[] {
  const current: PickerFilters = { ...filters };
  const levels: PickerFilters[] = [{ ...current }];
  for (const key of RELAX_ORDER) {
    delete current[key];
    levels.push({ ...current });
  }
  return levels;
}

/**
 * Returns a new recent-ids list with `id` added at the front, kept unique and
 * capped at the number of activities the picker avoids repeating.
 */
export function recordRecentPick(
  recentIds: readonly string[],
  id: string,
): string[] {
  return [id, ...recentIds.filter((recentId) => recentId !== id)].slice(
    0,
    AVOID_RECENT_COUNT,
  );
}

function pickRandom<T>(items: readonly T[], random: () => number): T {
  const raw = random();
  const bounded = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 1) : 0;
  const index = Math.min(items.length - 1, Math.floor(bounded * items.length));
  return items[index];
}

/**
 * Picks one activity for the given preferences.
 *
 * - Prefers activities that are not among the last 5 shown (`recentIds`).
 * - If every matching activity was shown recently, repeats a matching one
 *   rather than ignoring the user's preferences.
 * - If nothing matches, relaxes filters one at a time in this order:
 *   energy, place, budget, social, time, mood. The last level uses all activities.
 * - Returns null only when `activities` is empty.
 */
export function pickActivity(
  activities: readonly Activity[],
  options: PickOptions = {},
): PickResult | null {
  const { filters = {}, recentIds = [], random = Math.random } = options;

  const recent = new Set<string>();
  for (const id of recentIds) {
    if (recent.size >= AVOID_RECENT_COUNT) {
      break;
    }
    recent.add(id);
  }

  const levels = fallbackLevels(filters);
  for (const [levelIndex, level] of levels.entries()) {
    const candidates = filterActivities(activities, level);
    if (candidates.length === 0) {
      continue;
    }
    const fresh = candidates.filter((activity) => !recent.has(activity.id));
    return {
      activity: pickRandom(fresh.length > 0 ? fresh : candidates, random),
      relaxed: levelIndex > 0,
    };
  }

  return null;
}
