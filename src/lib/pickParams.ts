import type { PickerFilters } from "@/lib/picker";
import {
  BUDGETS,
  MOODS,
  SOCIALS,
  TIME_SLOTS,
  type Budget,
  type Mood,
  type Social,
} from "@/types/activity";

/** Either a URLSearchParams or the plain object Next.js passes as `searchParams`. */
export type PickSearchParams =
  URLSearchParams | Readonly<Record<string, string | string[] | undefined>>;

function firstValue(params: PickSearchParams, key: string): string | undefined {
  if (params instanceof URLSearchParams) {
    return params.get(key) ?? undefined;
  }
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

function isOneOf<T extends string>(
  options: readonly T[],
  value: string | undefined,
): value is T {
  return value !== undefined && (options as readonly string[]).includes(value);
}

/**
 * Reads "Help me pick" answers from URL search params.
 * Only known keys with allowed values are kept; anything else is ignored.
 */
export function parsePickFilters(params: PickSearchParams): PickerFilters {
  const filters: PickerFilters = {};

  const mood = firstValue(params, "mood");
  if (isOneOf<Mood>(MOODS, mood)) {
    filters.mood = mood;
  }

  const rawTime = firstValue(params, "time");
  const time = TIME_SLOTS.find((slot) => String(slot) === rawTime);
  if (time !== undefined) {
    filters.time = time;
  }

  const social = firstValue(params, "social");
  if (isOneOf<Social>(SOCIALS, social)) {
    filters.social = social;
  }

  const budget = firstValue(params, "budget");
  if (isOneOf<Budget>(BUDGETS, budget)) {
    filters.budget = budget;
  }

  return filters;
}

/** Turns answers into a canonical query string without the leading "?". */
export function filtersToQueryString(filters: PickerFilters = {}): string {
  const params = new URLSearchParams();
  if (filters.mood !== undefined) {
    params.set("mood", filters.mood);
  }
  if (filters.time !== undefined) {
    params.set("time", String(filters.time));
  }
  if (filters.social !== undefined) {
    params.set("social", filters.social);
  }
  if (filters.budget !== undefined) {
    params.set("budget", filters.budget);
  }
  return params.toString();
}

/** The /pick URL for the given answers, e.g. "/pick?mood=tired&time=15". */
export function pickHref(filters: PickerFilters = {}): string {
  const query = filtersToQueryString(filters);
  return query === "" ? "/pick" : `/pick?${query}`;
}
