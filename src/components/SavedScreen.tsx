"use client";

import { useEffect, useRef, useState } from "react";

import { ActivityCard, CATEGORY_LABELS } from "@/components/ActivityCard";
import { EmptyState } from "@/components/EmptyState";
import { Highlight } from "@/components/Highlight";
import { ArrowLeftIcon } from "@/components/Icons";
import {
  containerClasses,
  focusTargetClasses,
  mainProps,
  pageTitleClasses,
  panelClasses,
  secondaryButtonClasses,
  solidButtonClasses,
  splitContainerClasses,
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

  const isEmpty = activeActivity === null && savedActivities.length === 0;

  return (
    <main
      {...mainProps}
      className={`${isEmpty ? splitContainerClasses : containerClasses} gap-8`}
    >
      <header className="flex flex-col gap-4 lg:gap-2">
        <h1
          ref={pageTitleRef}
          tabIndex={-1}
          className={`${pageTitleClasses} ${focusTargetClasses}`}
        >
          <Highlight tone="connect">Saved</Highlight>
        </h1>
        <p className="text-base leading-relaxed text-muted">
          Activities you kept for later.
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
            aria-label="Back to saved"
            onClick={() => setActiveActivity(null)}
            className={`${secondaryButtonClasses} w-fit`}
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Saved
          </button>
        </section>
      ) : isEmpty ? (
        <EmptyState message="Nothing saved yet. Press Save on an activity to keep it here." />
      ) : (
        <ul className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:gap-6">
          {savedActivities.map((activity) => {
            const titleId = rowTitleId(activity.id);
            return (
              <li key={activity.id}>
                <article
                  aria-labelledby={titleId}
                  className={`${panelClasses} flex h-full flex-col gap-3 p-5`}
                >
                  <div className="flex flex-wrap items-center gap-3 font-mono text-xs font-bold uppercase">
                    <span
                      data-tone={activity.category}
                      className="rounded-full border-2 border-outline bg-tone px-3 py-1 text-tone-ink"
                    >
                      {CATEGORY_LABELS[activity.category]}
                    </span>
                    <span className="inline-flex items-center gap-2 text-muted">
                      {activity.minutes}&nbsp;min
                    </span>
                  </div>
                  <h2
                    id={titleId}
                    tabIndex={-1}
                    className={`text-section font-extrabold tracking-tight text-ink ${focusTargetClasses}`}
                  >
                    {activity.title}
                  </h2>
                  <p className="text-base leading-relaxed text-muted">
                    {activity.description}
                  </p>
                  <div className="mt-auto flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveActivity(activity)}
                      className={solidButtonClasses}
                    >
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
