"use client";

import Link from "next/link";
import { useCallback, useState } from "react";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import {
  CheckIcon,
  ClockIcon,
  GearIcon,
  SparklesIcon,
  TrashIcon,
} from "@/components/Icons";
import {
  containerClasses,
  dangerButtonClasses,
  mainProps,
  pageTitleClasses,
  primaryActionClasses,
  secondaryButtonClasses,
} from "@/components/ui";
import { activities } from "@/data/activities";
import { useHistory } from "@/hooks/useHistory";
import { gameById } from "@/lib/games/catalog";
import { formatPlay } from "@/lib/games/play";
import { groupHistoryByDay } from "@/lib/history";
import type { HistoryEntry } from "@/types/history";

const ACTIVITY_TITLES = new Map(
  activities.map((activity) => [activity.id, activity.title]),
);

function titleFor({ activityId, play }: HistoryEntry): string {
  return play
    ? formatPlay(play)
    : (ACTIVITY_TITLES.get(activityId) ??
        gameById(activityId)?.name ??
        "Unknown activity");
}

export function HistoryScreen() {
  const { entries, clearHistory } = useHistory();
  const [confirmingClear, setConfirmingClear] = useState(false);
  const groups = entries.length === 0 ? [] : groupHistoryByDay(entries);

  const closeDialog = useCallback(() => {
    setConfirmingClear(false);
  }, []);

  const confirmClear = useCallback(() => {
    clearHistory();
    setConfirmingClear(false);
  }, [clearHistory]);

  return (
    <main
      {...mainProps}
      // From `lg` up the list has a column of its own, beside the page's title.
      className={`${containerClasses} gap-8 lg:grid lg:grid-cols-[18rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-16 lg:gap-y-6`}
    >
      <header className="flex flex-col gap-4 lg:gap-2">
        <div className="flex items-center justify-between gap-4">
          <h1 className={pageTitleClasses}>History</h1>
          {/* From `sm` up there is a gear in the header. */}
          <Link
            href="/settings"
            className={`${secondaryButtonClasses} px-4 sm:hidden`}
          >
            <GearIcon className="h-5 w-5" />
            Settings
          </Link>
        </div>
        <p className="text-base leading-relaxed text-muted">
          Everything you have finished, newest first.
        </p>
      </header>

      {entries.length === 0 ? (
        <div className="flex flex-col items-start gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-2">
          <ClockIcon className="h-6 w-6 text-primary" />
          <p className="text-base leading-relaxed text-muted">
            Nothing here yet. Finish an activity or a game and it will show up
            here.
          </p>
          <Link href="/" className={primaryActionClasses}>
            <SparklesIcon className="h-4 w-4" />
            Surprise me
          </Link>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 lg:flex-col lg:items-start">
            <p className="text-sm font-medium text-muted lg:text-base">
              {entries.length}{" "}
              {entries.length === 1
                ? "activity completed"
                : "activities completed"}
            </p>
            <button
              type="button"
              onClick={() => setConfirmingClear(true)}
              className={dangerButtonClasses}
            >
              <TrashIcon className="h-4 w-4" />
              Clear history
            </button>
          </div>

          <div className="flex flex-col gap-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-2">
            {groups.map((group) => (
              <section
                key={group.dayKey}
                aria-labelledby={`history-day-${group.dayKey}`}
                className="flex flex-col gap-4"
              >
                <h2
                  id={`history-day-${group.dayKey}`}
                  className="text-base font-semibold text-muted"
                >
                  {group.label}
                </h2>
                <ul className="flex flex-col gap-4">
                  {group.entries.map((entry) => (
                    <li key={entry.id} className="flex items-start gap-4">
                      <CheckIcon className="mt-1 h-6 w-6 shrink-0 text-primary" />
                      <div className="flex min-w-0 flex-1 flex-col gap-2">
                        <p className="text-base font-semibold text-ink">
                          {titleFor(entry)}
                        </p>
                        <div className="flex flex-wrap items-center gap-4 text-sm text-muted">
                          <span>{entry.minutesSpent}&nbsp;min</span>
                          {entry.finishedEarly ? (
                            <span>Finished early</span>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirmingClear}
        title="Clear history?"
        description="This removes all completed activities from this device. This can't be undone."
        confirmLabel="Clear all"
        onConfirm={confirmClear}
        onCancel={closeDialog}
      />
    </main>
  );
}
