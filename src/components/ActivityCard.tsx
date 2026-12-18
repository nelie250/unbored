"use client";

import { useReducer, type ReactNode } from "react";

import { useSavedActivities } from "@/hooks/useSavedActivities";
import { cardStatusReducer } from "@/lib/cardState";
import type { Activity, Category } from "@/types/activity";

export const CATEGORY_LABELS: Record<Category, string> = {
  create: "Create",
  learn: "Learn",
  move: "Move",
  connect: "Connect",
  explore: "Explore",
  relax: "Relax",
  help: "Help",
};

const primaryButtonClasses =
  "inline-flex min-h-10 items-center justify-center rounded-lg bg-teal-700 px-4 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none";

const secondaryButtonClasses =
  "inline-flex min-h-10 items-center justify-center rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-stone-900 transition-colors hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none";

const saveButtonBaseClasses =
  "inline-flex min-h-10 items-center justify-center rounded-lg border px-4 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none";

export interface ActivityCardProps {
  activity: Activity;
  /** Picks a fresh activity (Skip and "Show me another"). */
  onAnother: () => void;
  /** Extra buttons shown next to the suggested-state actions. */
  extraActions?: ReactNode;
}

/**
 * Shows one activity with its accept / skip / save actions.
 * Its status (suggested -> in-progress -> done) is a pure reducer in
 * `src/lib/cardState.ts`; the parent should key this card by activity so a new
 * suggestion starts fresh.
 */
export function ActivityCard({
  activity,
  onAnother,
  extraActions,
}: ActivityCardProps) {
  const [status, dispatch] = useReducer(cardStatusReducer, "suggested");
  const { isSaved, toggleSaved } = useSavedActivities();
  const saved = isSaved(activity.id);

  function handleAnother() {
    dispatch("new");
    onAnother();
  }

  return (
    <article
      data-status={status}
      className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full bg-teal-50 px-2.5 py-0.5 font-medium text-teal-800">
          {CATEGORY_LABELS[activity.category]}
        </span>
        <span className="text-stone-600">{activity.minutes} min</span>
      </div>
      <h2 className="text-xl font-semibold text-stone-900">{activity.title}</h2>
      <p className="text-stone-700">{activity.description}</p>

      {status === "suggested" ? (
        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={() => dispatch("accept")}
            className={primaryButtonClasses}
          >
            Let&apos;s do it
          </button>
          <button
            type="button"
            onClick={handleAnother}
            className={secondaryButtonClasses}
          >
            Skip
          </button>
          <button
            type="button"
            aria-pressed={saved}
            onClick={() => toggleSaved(activity.id)}
            className={`${saveButtonBaseClasses} ${
              saved
                ? "border-teal-700 bg-teal-50 text-teal-800 hover:bg-teal-100"
                : "border-stone-300 bg-white text-stone-900 hover:bg-stone-100"
            }`}
          >
            Save
          </button>
          {extraActions}
        </div>
      ) : null}

      {status === "in-progress" ? (
        <div className="flex flex-col gap-3 pt-1">
          {/* Timer placeholder: Step 7 replaces this block with the countdown. */}
          <div
            data-testid="timer-placeholder"
            className="flex min-h-14 flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-teal-700/40 bg-teal-50/40 px-4 py-3"
          >
            <span className="text-sm font-semibold text-teal-800">
              In progress
            </span>
            <span className="text-sm text-stone-500">Timer goes here</span>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => dispatch("finish")}
              className={primaryButtonClasses}
            >
              I did it
            </button>
            <button
              type="button"
              onClick={() => dispatch("cancel")}
              className={secondaryButtonClasses}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {status === "done" ? (
        <div className="flex flex-col gap-3 pt-1">
          <p className="text-base font-medium text-teal-800">
            Nice! You did it.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleAnother}
              className={primaryButtonClasses}
            >
              Show me another
            </button>
          </div>
        </div>
      ) : null}
    </article>
  );
}
