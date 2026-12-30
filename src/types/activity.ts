import type { GameId } from "@/types/games";

export const MOODS = [
  "bored",
  "tired",
  "motivated",
  "adventurous",
  "lonely",
] as const;

export type Mood = (typeof MOODS)[number];

export const TIME_SLOTS = [5, 15, 30, 60, 120] as const;

export type TimeSlot = (typeof TIME_SLOTS)[number];

export const SOCIALS = ["alone", "with-people", "either"] as const;

export type Social = (typeof SOCIALS)[number];

export const BUDGETS = ["free", "low"] as const;

export type Budget = (typeof BUDGETS)[number];

export const CATEGORIES = [
  "create",
  "learn",
  "move",
  "connect",
  "explore",
  "relax",
  "help",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const PLACES = ["home", "outside", "anywhere"] as const;

export type Place = (typeof PLACES)[number];

export const ENERGIES = ["low", "medium", "high"] as const;

export type Energy = (typeof ENERGIES)[number];

export interface Activity {
  /** Kebab-case, unique across all activities. */
  id: string;
  /** Short and imperative, e.g. "Sketch the object closest to you". */
  title: string;
  /** One or two warm, plain-English sentences. */
  description: string;
  category: Category;
  moods: Mood[];
  /** Typical duration in minutes. */
  minutes: number;
  social: Social;
  budget: Budget;
  place: Place;
  /** How much effort it takes, from restful to active. */
  energy: Energy;
  /** Two to four short imperative steps, each under 80 characters. */
  steps: string[];
  /** One optional practical tip. */
  tip?: string;
  /**
   * Marks the tip as safety advice, so it is shown before accepting. Tips on
   * outside activities are always shown then and do not need this.
   */
  tipIsSafety?: true;
  /** The game this is about; the card then opens it instead of a timer. */
  play?: GameId;
}
