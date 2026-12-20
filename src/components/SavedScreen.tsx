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
import { activities } from "@/data/activities";
import { useSavedActivities } from "@/hooks/useSavedActivities";
import { savedIdsNewestFirst } from "@/lib/saved";
import type { Activity } from "@/types/activity";

const ACTIVITY_BY_ID = new Map(
  activities.map((activity) => [activity.id, activity]),
);
const VALID_ACTIVITY_IDS: ReadonlySet<string> = new Set(ACTIVITY_BY_ID.keys());

const primaryButtonClasses =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-primary to-brand-pink px-4 text-sm font-semibold text-on-accent shadow-card transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-lift active:translate-y-0 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

const secondaryButtonClasses =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-line/70 bg-surface/70 px-4 text-sm font-semibold text-ink shadow-sm backdrop-blur-sm transition-transform duration-150 hover:-translate-y-0.5 hover:border-focus/50 hover:bg-surface active:translate-y-0 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

const primaryLinkClasses =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-primary to-brand-pink px-5 text-base font-semibold text-on-accent shadow-card transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-lift active:translate-y-0 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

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
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <header className="flex flex-col gap-3 rounded-3xl border border-line/50 bg-surface/70 p-6 shadow-card backdrop-blur-md sm:p-8">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Saved
        </h1>
        <p className="max-w-lg text-lg leading-relaxed text-muted">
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
        <div className="flex flex-col items-start gap-4 rounded-3xl border border-line/60 bg-surface/70 p-6 shadow-card backdrop-blur-md sm:p-8">
          <span
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/15 to-brand-pink/15 text-accent-ink shadow-sm"
          >
            <BookmarkIcon className="h-5 w-5" />
          </span>
          <p className="leading-relaxed text-muted">
            Nothing saved yet. Tap Save on any suggestion to keep it here.
          </p>
          <Link href="/" className={primaryLinkClasses}>
            <SparklesIcon className="h-5 w-5" />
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
                  className="flex flex-col gap-3 rounded-3xl border border-line/60 bg-surface/70 p-5 shadow-card backdrop-blur-md transition-transform duration-200 hover:-translate-y-0.5 hover:border-focus/40 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-6"
                >
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-semibold tracking-wide text-accent-ink">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-primary"
                      />
                      {CATEGORY_LABELS[activity.category]}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-line/60 bg-surface/80 px-2.5 py-1 text-xs font-medium text-muted">
                      <ClockIcon className="h-3.5 w-3.5 text-muted" />
                      {activity.minutes} min
                    </span>
                  </div>
                  <h2
                    id={titleId}
                    className="text-xl font-semibold tracking-tight text-ink sm:text-2xl"
                  >
                    {activity.title}
                  </h2>
                  <p className="text-[15px] leading-relaxed text-muted">
                    {activity.description}
                  </p>
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveActivity(activity)}
                      className={primaryButtonClasses}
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
