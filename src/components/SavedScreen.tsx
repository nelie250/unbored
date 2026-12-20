"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { ActivityCard, CATEGORY_LABELS } from "@/components/ActivityCard";
import {
  ArrowLeftIcon,
  BookmarkIcon,
  ClockIcon,
  SparklesIcon,
} from "@/components/Icons";
import {
  containerClasses,
  primaryActionClasses,
  secondaryButtonClasses,
  solidButtonClasses,
} from "@/components/ui";
import { activities } from "@/data/activities";
import { useSavedActivities } from "@/hooks/useSavedActivities";
import { savedIdsNewestFirst } from "@/lib/saved";
import type { Activity } from "@/types/activity";

const ACTIVITY_BY_ID = new Map(
  activities.map((activity) => [activity.id, activity]),
);
const VALID_ACTIVITY_IDS: ReadonlySet<string> = new Set(ACTIVITY_BY_ID.keys());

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
    <main className={`${containerClasses} gap-8`}>
      <header className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Saved</h1>
        <p className="text-base leading-relaxed text-muted">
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
            <ArrowLeftIcon className="h-4 w-4" />
            Back to saved
          </button>
        </section>
      ) : savedActivities.length === 0 ? (
        <div className="flex flex-col items-start gap-4">
          <BookmarkIcon className="h-6 w-6 text-primary" />
          <p className="text-base leading-relaxed text-muted">
            Nothing saved yet. Tap Save on any suggestion to keep it here.
          </p>
          <Link href="/" className={primaryActionClasses}>
            <SparklesIcon className="h-4 w-4" />
            Surprise me
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-8">
          {savedActivities.map((activity) => {
            const titleId = `saved-activity-${activity.id}`;
            return (
              <li key={activity.id}>
                <article
                  aria-labelledby={titleId}
                  className="flex flex-col gap-4"
                >
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <span className="inline-flex items-center gap-2 font-semibold text-accent-ink">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full bg-primary"
                      />
                      {CATEGORY_LABELS[activity.category]}
                    </span>
                    <span className="inline-flex items-center gap-2 text-muted">
                      <ClockIcon className="h-4 w-4" />
                      {activity.minutes} min
                    </span>
                  </div>
                  <h2
                    id={titleId}
                    className="text-2xl font-bold tracking-tight text-ink"
                  >
                    {activity.title}
                  </h2>
                  <p className="text-base leading-relaxed text-muted">
                    {activity.description}
                  </p>
                  <div className="flex flex-wrap gap-4 pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveActivity(activity)}
                      className={solidButtonClasses}
                    >
                      <SparklesIcon className="h-4 w-4" />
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
