import type { Energy, Place } from "@/types/activity";

export const PLACE_LABELS: Record<Place, string> = {
  home: "At home",
  outside: "Outside",
  anywhere: "Anywhere",
};

export const ENERGY_LABELS: Record<Energy, string> = {
  low: "Low energy",
  medium: "Medium energy",
  high: "High energy",
};
