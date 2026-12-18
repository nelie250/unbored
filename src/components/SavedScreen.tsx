"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { ActivityCard, CATEGORY_LABELS } from "@/components/ActivityCard";
import { activities } from "@/data/activities";
import { useSavedActivities } from "@/hooks/useSavedActivities";
import { savedIdsNewestFirst } from "@/lib/saved";
import type { Activity } from "@/types/activity";

const ACTIVITY_BY_ID = new Map(
  activities.map((activity) => [activity.id, activity]),
);
const VALID_ACTIVITY_IDS: ReadonlySet<string> = new Set(ACTIVITY_BY_ID.keys());

const primaryButtonClasses =
  "inline-flex min-h-10 items-center justify-center rounded-lg bg-teal-700 px-4 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none";

const secondaryButtonClasses =
  "inline-flex min-h-10 items-center justify-center rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-stone-900 transition-colors hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none";

const primaryLinkClasses =
  "inline-flex min-h-12 items-center justify-center rounded-xl bg-teal-700 px-5 text-base font-medium text-white transition-colors hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-50 focus-visible:outline-none";

export function SavedScreen() {
  const { savedIds, removeSaved, pruneSaved } = useSavedActivities();
  const [activeActivity, setActiveActivity] = useState<Activity | null>(null);

  const hasUnknownSavedIds = savedIds.some((id) => !VALID_ACTIVITY_IDS.has(id));

  // Quietly drop saved ids that no longer exist in the activity data.
  useEffect(() => {
    if (hasUnknownSavedIds) {
      pruneSaved(VALID_ACTIVITY_IDS);
    }
  }, [hasUnknownSavedIds, pruneSaved]);

  const savedActivities = savedIdsNewestFirst(savedIds).flatMap((id) => {
    const activity = ACTIVITY_BY_ID.get(id);
    return activity ? [activity] : [];
  });

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-10 sm:max-w-lg sm:px-6 sm:py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
          Saved
        </h1>
        <p className="text-lg text-stone-600">
          Activities you kept for later, newest first.
        </p>
      </header>

      {activeActivity ? (
        <section aria-label="Activity" className="flex flex-col gap-4">
          <ActivityCard
            key={activeActivity.id}
            activity={activeActivity}
            onAnother={() => setActiveActivity(null)}
          />
          <button
            type="button"
            onClick={() => setActiveActivity(null)}
            className={`${secondaryButtonClasses} w-fit`}
          >
            Back to saved
          </button>
        </section>
      ) : savedActivities.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <p className="text-stone-700">
            Nothing saved yet. Tap Save on any suggestion to keep it here.
          </p>
          <Link href="/" className={primaryLinkClasses}>
            Surprise me
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {savedActivities.map((activity) => {
            const titleId = `saved-activity-${activity.id}`;
            return (
              <li key={activity.id}>
                <article
                  aria-labelledby={titleId}
                  className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 font-medium text-teal-800">
                      {CATEGORY_LABELS[activity.category]}
                    </span>
                    <span className="text-stone-600">
                      {activity.minutes} min
                    </span>
                  </div>
                  <h2
                    id={titleId}
                    className="text-xl font-semibold text-stone-900"
                  >
                    {activity.title}
                  </h2>
                  <p className="text-stone-700">{activity.description}</p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveActivity(activity)}
                      className={primaryButtonClasses}
                    >
                      Do it now
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSaved(activity.id)}
                      className={secondaryButtonClasses}
                    >
                      Remove
                    </button>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
