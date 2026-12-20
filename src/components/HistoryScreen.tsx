"use client";

import Link from "next/link";
import { useCallback, useState } from "react";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import {
  CheckIcon,
  ClockIcon,
  SparklesIcon,
  TrashIcon,
} from "@/components/Icons";
import { activities } from "@/data/activities";
import { useHistory } from "@/hooks/useHistory";
import { groupHistoryByDay } from "@/lib/history";

const ACTIVITY_TITLES = new Map(
  activities.map((activity) => [activity.id, activity.title]),
);

const primaryLinkClasses =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-teal-700 to-teal-800 px-5 text-base font-semibold text-white shadow-lg shadow-teal-900/25 transition-all duration-150 hover:-translate-y-0.5 hover:from-teal-800 hover:to-teal-900 active:translate-y-0 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-50 focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

const clearButtonClasses =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 shadow-sm shadow-stone-900/5 transition-all duration-150 hover:-translate-y-0.5 hover:border-red-300 hover:bg-red-50 active:translate-y-0 focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-50 focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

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
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl">
          History
        </h1>
        <p className="max-w-lg text-lg leading-relaxed text-stone-600">
          Everything you have finished, newest first.
        </p>
      </header>

      {entries.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-3xl border border-white/70 bg-white/85 p-6 shadow-xl ring-1 shadow-stone-900/[0.04] ring-stone-900/[0.03] backdrop-blur-sm sm:p-8">
          <span
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700"
          >
            <ClockIcon className="h-5 w-5" />
          </span>
          <p className="leading-relaxed text-stone-700">
            Nothing here yet. Finish an activity and it will show up here.
          </p>
          <Link href="/" className={primaryLinkClasses}>
            <SparklesIcon className="h-5 w-5" />
            Surprise me
          </Link>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-stone-600">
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
              <TrashIcon className="h-4 w-4" />
              Clear history
            </button>
          </div>

          <div className="flex flex-col gap-7">
            {groups.map((group) => (
              <section
                key={group.dayKey}
                aria-labelledby={`history-day-${group.dayKey}`}
                className="flex flex-col gap-2.5"
              >
                <h2
                  id={`history-day-${group.dayKey}`}
                  className="px-1 text-sm font-semibold tracking-wide text-stone-500"
                >
                  {group.label}
                </h2>
                <ul className="flex flex-col gap-2">
                  {group.entries.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-start gap-3 rounded-2xl border border-white/70 bg-white/85 p-4 shadow-sm ring-1 shadow-stone-900/[0.04] ring-stone-900/[0.02] backdrop-blur-sm transition-colors duration-150 hover:border-stone-200 hover:bg-white"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700"
                      >
                        <CheckIcon className="h-4 w-4" />
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <p className="font-semibold text-stone-950">
                          {titleForActivity(entry.activityId)}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-sm text-stone-600">
                          <span>{entry.minutesSpent} min</span>
                          {entry.finishedEarly ? (
                            <span className="rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-xs font-medium text-stone-700">
                              Finished early
                            </span>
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
