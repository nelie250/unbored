"use client";

import Link from "next/link";
import { useCallback, useState } from "react";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { activities } from "@/data/activities";
import { useHistory } from "@/hooks/useHistory";
import { groupHistoryByDay } from "@/lib/history";

const ACTIVITY_TITLES = new Map(
  activities.map((activity) => [activity.id, activity.title]),
);

const primaryLinkClasses =
  "inline-flex min-h-12 items-center justify-center rounded-xl bg-teal-700 px-5 text-base font-medium text-white transition-colors hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-50 focus-visible:outline-none";

const secondaryLinkClasses =
  "inline-flex min-h-12 w-fit items-center justify-center rounded-xl border border-stone-300 bg-white px-5 text-base font-medium text-stone-900 transition-colors hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-50 focus-visible:outline-none";

const clearButtonClasses =
  "inline-flex min-h-10 items-center justify-center rounded-lg border border-red-300 bg-white px-4 text-sm font-medium text-red-800 transition-colors hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-50 focus-visible:outline-none";

function titleForActivity(activityId: string): string {
  return ACTIVITY_TITLES.get(activityId) ?? "Unknown activity";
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
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-10 sm:max-w-lg sm:px-6 sm:py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
          History
        </h1>
        <p className="text-lg text-stone-600">
          Everything you have finished, newest first.
        </p>
      </header>

      {entries.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <p className="text-stone-700">
            Nothing here yet. Finish an activity and it will show up here.
          </p>
          <Link href="/" className={primaryLinkClasses}>
            Surprise me
          </Link>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-stone-600">
              {entries.length}{" "}
              {entries.length === 1
                ? "activity completed"
                : "activities completed"}
            </p>
            <button
              type="button"
              onClick={() => setConfirmingClear(true)}
              className={clearButtonClasses}
            >
              Clear history
            </button>
          </div>

          <div className="flex flex-col gap-6">
            {groups.map((group) => (
              <section
                key={group.dayKey}
                aria-labelledby={`history-day-${group.dayKey}`}
                className="flex flex-col gap-2"
              >
                <h2
                  id={`history-day-${group.dayKey}`}
                  className="text-base font-semibold text-stone-900"
                >
                  {group.label}
                </h2>
                <ul className="flex flex-col gap-2">
                  {group.entries.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex flex-col gap-1 rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
                    >
                      <p className="font-medium text-stone-900">
                        {titleForActivity(entry.activityId)}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-sm text-stone-600">
                        <span>{entry.minutesSpent} min</span>
                        {entry.finishedEarly ? (
                          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-700">
                            Finished early
                          </span>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}

      <Link href="/" className={secondaryLinkClasses}>
        Back to home
      </Link>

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
