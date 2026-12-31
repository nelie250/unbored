"use client";

import Link from "next/link";
import { useCallback, useState } from "react";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";
import { Highlight } from "@/components/Highlight";
import { CheckIcon, GearIcon, TrashIcon } from "@/components/Icons";
import {
  dangerButtonClasses,
  mainProps,
  pageTitleClasses,
  panelClasses,
  secondaryButtonClasses,
  splitContainerClasses,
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
    <main {...mainProps} className={`${splitContainerClasses} gap-8`}>
      <header className="flex flex-col gap-4 lg:gap-2">
        <div className="flex items-center justify-between gap-4">
          <h1 className={pageTitleClasses}>
            <Highlight tone="relax">History</Highlight>
          </h1>
          {/* From `sm` up there is a gear in the header. */}
          <Link
            href="/settings"
            aria-label="Settings"
            className={`${secondaryButtonClasses} min-w-12 px-0! sm:hidden`}
          >
            <GearIcon className="h-6 w-6" />
          </Link>
        </div>
        <p className="text-base leading-relaxed text-muted">
          What you have finished.
        </p>
      </header>

      {entries.length === 0 ? (
        <EmptyState message="Nothing here yet. Finish an activity or a game and it will show up here." />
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
              aria-label="Clear history"
              title="Clear history"
              className={`${dangerButtonClasses} min-w-12 px-0! lg:min-w-11`}
            >
              <TrashIcon className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-col gap-8 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            {groups.map((group) => (
              <section
                key={group.dayKey}
                aria-labelledby={`history-day-${group.dayKey}`}
                className="flex flex-col gap-3"
              >
                <h2
                  id={`history-day-${group.dayKey}`}
                  className="font-mono text-sm font-bold tracking-wider text-muted uppercase"
                >
                  {group.label}
                </h2>
                <ul
                  className={`${panelClasses} flex flex-col divide-y divide-line px-4 sm:px-5`}
                >
                  {group.entries.map((entry) => (
                    <li key={entry.id} className="flex items-start gap-3 py-4">
                      <CheckIcon
                        strokeWidth={3}
                        className="h-7 w-7 shrink-0 rounded-full border-2 border-outline bg-action p-1 text-on-action"
                      />
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <p className="text-base font-semibold text-ink">
                          {titleFor(entry)}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-4 font-mono text-xs font-bold text-muted uppercase">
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
