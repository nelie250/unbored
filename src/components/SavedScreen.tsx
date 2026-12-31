"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { ActivityCard, CATEGORY_LABELS } from "@/components/ActivityCard";
import {
  ArrowLeftIcon,
  BookmarkIcon,
  ClockIcon,
  SparklesIcon,
} from "@/components/Icons";
import {
  containerClasses,
  focusTargetClasses,
  mainProps,
  pageTitleClasses,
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

function rowTitleId(activityId: string): string {
  return `saved-activity-${activityId}`;
}

export function SavedScreen() {
  const { savedIds, removeSaved, pruneSaved } = useSavedActivities();
  const [activeActivity, setActiveActivity] = useState<Activity | null>(null);

  const pageTitleRef = useRef<HTMLHeadingElement>(null);
  const lastOpenedId = useRef<string | null>(null);

  // After closing the card, go back to the row it came from. If that activity
  // is no longer saved, use the page title.
  useEffect(() => {
    if (activeActivity) {
      lastOpenedId.current = activeActivity.id;
      return;
    }
    if (lastOpenedId.current === null) {
      return;
    }
    const row = document.getElementById(rowTitleId(lastOpenedId.current));
    lastOpenedId.current = null;
    (row ?? pageTitleRef.current)?.focus();
  }, [activeActivity]);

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
    <main {...mainProps} className={`${containerClasses} gap-8`}>
      <header className="flex flex-col gap-4 lg:gap-2">
        <h1
          ref={pageTitleRef}
          tabIndex={-1}
          className={`${pageTitleClasses} ${focusTargetClasses}`}
        >
          Saved
        </h1>
        <p className="text-base leading-relaxed text-muted">
          Activities you kept for later, newest first.
        </p>
      </header>

      {activeActivity ? (
        <section
          aria-label="Activity"
          className="flex flex-col gap-4 lg:max-w-2xl"
        >
          <ActivityCard
            key={activeActivity.id}
            activity={activeActivity}
            onAnother={() => setActiveActivity(null)}
            focusOnMount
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
        <ul className="flex flex-col divide-y divide-line lg:grid lg:grid-cols-2 lg:gap-x-12 lg:divide-y-0">
          {savedActivities.map((activity) => {
            const titleId = rowTitleId(activity.id);
            return (
              <li
                key={activity.id}
                className="py-8 first:pt-0 lg:border-t lg:border-line lg:py-6 lg:first:pt-6"
              >
                <article
                  aria-labelledby={titleId}
                  className="flex flex-col gap-4 lg:h-full lg:gap-3"
                >
                  <div className="flex flex-wrap items-center gap-4 text-sm">
                    <span
                      data-tone={activity.category}
                      className="rounded-full bg-tone px-3 py-1 font-semibold text-tone-ink"
                    >
                      {CATEGORY_LABELS[activity.category]}
                    </span>
                    <span className="inline-flex items-center gap-2 text-muted">
                      <ClockIcon className="h-4 w-4" />
                      {activity.minutes}&nbsp;min
                    </span>
                  </div>
                  <h2
                    id={titleId}
                    tabIndex={-1}
                    className={`text-2xl font-bold tracking-tight text-ink lg:text-xl ${focusTargetClasses}`}
                  >
                    {activity.title}
                  </h2>
                  <p className="text-base leading-relaxed text-muted">
                    {activity.description}
                  </p>
                  <div className="flex flex-wrap gap-4 pt-2 lg:mt-auto lg:gap-3">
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
                      onClick={() => {
                        removeSaved(activity.id);
                        pageTitleRef.current?.focus();
                      }}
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
