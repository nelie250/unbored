import type { Activity } from "@/types/activity";

/**
 * The tip to show before an activity is accepted: any tip for an outside
 * activity, and tips marked as safety advice. Other tips wait until later.
 */
export function tipBeforeAccepting(
  activity: Pick<Activity, "place" | "tip" | "tipIsSafety">,
): string | undefined {
  return activity.place === "outside" || activity.tipIsSafety
    ? activity.tip
    : undefined;
}
