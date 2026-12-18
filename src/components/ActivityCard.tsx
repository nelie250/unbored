"use client";

import { useEffect, useReducer, useState, type ReactNode } from "react";

import { useCountdown } from "@/hooks/useCountdown";
import { useHistory } from "@/hooks/useHistory";
import { useSavedActivities } from "@/hooks/useSavedActivities";
import { cardStatusReducer } from "@/lib/cardState";
import { formatStreakMessage } from "@/lib/streak";
import {
  MINUTE_MS,
  formatIsoDuration,
  formatSpokenTime,
  formatTime,
} from "@/lib/timer";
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

const ADD_TIME_MINUTES = 5;
const DEFAULT_DONE_MESSAGE = "Nice! You did it.";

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
 * Shows one activity with its accept / skip / save actions and, once
 * accepted, the countdown timer.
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
  const [announcement, setAnnouncement] = useState("");
  const [doneMessage, setDoneMessage] = useState(DEFAULT_DONE_MESSAGE);
  const countdown = useCountdown({ minutes: activity.minutes });
  const { addEntry } = useHistory();
  const { isSaved, toggleSaved } = useSavedActivities();
  const saved = isSaved(activity.id);

  const inProgress = status === "in-progress";
  const timeUp = inProgress && countdown.isFinished;
  const ticking = inProgress && countdown.status === "running";
  const remainingMs = countdown.remainingMs;

  // Keep the tab title in step with the running countdown, then restore it.
  useEffect(() => {
    if (!ticking) {
      return undefined;
    }
    const originalTitle = document.title;
    document.title = `${formatTime(remainingMs)} · Unbored`;
    return () => {
      document.title = originalTitle;
    };
  }, [ticking, remainingMs]);

  const liveMessage = !inProgress ? "" : timeUp ? "Time's up!" : announcement;

  const progress =
    countdown.durationMs > 0
      ? Math.min(100, Math.max(0, (remainingMs / countdown.durationMs) * 100))
      : 0;

  function handleAccept() {
    countdown.start();
    dispatch("accept");
    setDoneMessage(DEFAULT_DONE_MESSAGE);
    setAnnouncement(
      `Timer started: ${activity.minutes} ${
        activity.minutes === 1 ? "minute" : "minutes"
      }.`,
    );
  }

  function handlePause() {
    countdown.pause();
    setAnnouncement("Timer paused.");
  }

  function handleResume() {
    countdown.resume();
    setAnnouncement("Timer resumed.");
  }

  function handleAddFiveMinutes() {
    countdown.addMinutes(ADD_TIME_MINUTES);
    setAnnouncement(`Timer resumed with ${ADD_TIME_MINUTES} more minutes.`);
  }

  function handleFinish() {
    const elapsedMs = Math.max(0, countdown.durationMs - countdown.remainingMs);
    const minutesSpent = Math.max(1, Math.round(elapsedMs / MINUTE_MS));
    const finishedEarly = !countdown.isFinished;
    const result = addEntry({
      activityId: activity.id,
      minutesSpent,
      finishedEarly,
    });

    setDoneMessage(
      result.streakIncreased
        ? formatStreakMessage(result.streak.current)
        : DEFAULT_DONE_MESSAGE,
    );
    countdown.reset();
    dispatch("finish");
    setAnnouncement("");
  }

  function handleCancel() {
    countdown.reset();
    dispatch("cancel");
    setDoneMessage(DEFAULT_DONE_MESSAGE);
    setAnnouncement("");
  }

  function handleAnother() {
    countdown.reset();
    dispatch("new");
    setDoneMessage(DEFAULT_DONE_MESSAGE);
    setAnnouncement("");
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

      <p
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {liveMessage}
      </p>

      {status === "suggested" ? (
        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={handleAccept}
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

      {inProgress && !timeUp ? (
        // aria-live="off" keeps the once-a-second time from being announced;
        // the status region above handles start/pause/resume/time's up.
        <div aria-live="off" className="flex flex-col gap-3 pt-1">
          <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-700/30 bg-teal-50/50 px-4 py-3">
            <span className="text-sm font-semibold text-teal-800">
              {countdown.isPaused ? "Paused" : "In progress"}
            </span>
            <time
              dateTime={formatIsoDuration(remainingMs)}
              aria-label={`${formatSpokenTime(remainingMs)} remaining`}
              className="font-mono text-2xl font-semibold text-stone-900 tabular-nums"
            >
              {formatTime(remainingMs)}
            </time>
          </div>
          <div
            role="progressbar"
            aria-label="Time remaining"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            aria-valuetext={`${formatSpokenTime(remainingMs)} remaining`}
            className="h-2 w-full overflow-hidden rounded-full bg-stone-200"
          >
            <div
              className="h-full rounded-full bg-teal-700 transition-[width] duration-500 ease-linear motion-reduce:transition-none"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={countdown.isPaused ? handleResume : handlePause}
              className={secondaryButtonClasses}
            >
              {countdown.isPaused ? "Resume" : "Pause"}
            </button>
            <button
              type="button"
              onClick={handleFinish}
              className={primaryButtonClasses}
            >
              I did it
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className={secondaryButtonClasses}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {timeUp ? (
        <div className="flex flex-col gap-3 pt-1">
          <p className="text-base font-medium text-stone-900">
            Time&apos;s up! Did you do it?
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleFinish}
              className={primaryButtonClasses}
            >
              I did it
            </button>
            <button
              type="button"
              onClick={handleAddFiveMinutes}
              className={secondaryButtonClasses}
            >
              Add 5 minutes
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className={secondaryButtonClasses}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {status === "done" ? (
        <div className="flex flex-col gap-3 pt-1">
          <p className="text-base font-medium text-teal-800">{doneMessage}</p>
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
