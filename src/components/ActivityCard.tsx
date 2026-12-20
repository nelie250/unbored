"use client";

import { useEffect, useReducer, useState, type ReactNode } from "react";

import {
  BookmarkIcon,
  CheckIcon,
  ClockIcon,
  SparklesIcon,
} from "@/components/Icons";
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
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-teal-700 to-teal-800 px-4 text-sm font-semibold text-white shadow-sm shadow-teal-900/25 transition-all duration-150 hover:-translate-y-0.5 hover:from-teal-800 hover:to-teal-900 active:translate-y-0 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

const secondaryButtonClasses =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800 shadow-sm shadow-stone-900/5 transition-all duration-150 hover:-translate-y-0.5 hover:border-stone-400 hover:bg-stone-50 active:translate-y-0 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

const saveButtonBaseClasses =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold shadow-sm shadow-stone-900/5 transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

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
      className="relative flex flex-col gap-4 overflow-hidden rounded-3xl border border-white/70 bg-white/85 p-5 shadow-xl ring-1 shadow-stone-900/[0.06] ring-stone-900/[0.03] backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-2xl hover:shadow-stone-900/[0.08] motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-6"
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal-500 via-teal-400 to-amber-300"
      />
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200/70 bg-teal-50 px-2.5 py-1 text-xs font-semibold tracking-wide text-teal-800">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-teal-600"
          />
          {CATEGORY_LABELS[activity.category]}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-medium text-stone-700">
          <ClockIcon className="h-3.5 w-3.5 text-stone-500" />
          {activity.minutes} min
        </span>
      </div>
      <h2 className="text-xl font-semibold tracking-tight text-stone-950 sm:text-2xl">
        {activity.title}
      </h2>
      <p className="text-[15px] leading-relaxed text-stone-600">
        {activity.description}
      </p>

      <p
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {liveMessage}
      </p>

      {status === "suggested" ? (
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleAccept}
            className={primaryButtonClasses}
          >
            <SparklesIcon className="h-4 w-4" />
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
                : "border-stone-300 bg-white text-stone-800 hover:border-stone-400 hover:bg-stone-50"
            }`}
          >
            <BookmarkIcon
              className={`h-4 w-4 transition-transform duration-150 ${
                saved ? "scale-105 fill-current" : ""
              }`}
            />
            Save
          </button>
          {extraActions}
        </div>
      ) : null}

      {inProgress && !timeUp ? (
        // aria-live="off" keeps the once-a-second time from being announced;
        // the status region above handles start/pause/resume/time's up.
        <div
          aria-live="off"
          className="flex flex-col gap-4 rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50/90 to-white p-4"
        >
          <div className="flex min-h-12 flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-teal-800">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full motion-reduce:animate-none ${
                  countdown.isPaused
                    ? "bg-stone-400"
                    : "animate-pulse bg-teal-600"
                }`}
              />
              {countdown.isPaused ? "Paused" : "In progress"}
            </span>
            <time
              dateTime={formatIsoDuration(remainingMs)}
              aria-label={`${formatSpokenTime(remainingMs)} remaining`}
              className="font-mono text-3xl font-semibold tracking-tight text-stone-950 tabular-nums"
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
            className="h-2.5 w-full overflow-hidden rounded-full bg-stone-200/80"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-teal-600 to-teal-500 transition-[width] duration-500 ease-linear motion-reduce:transition-none"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex flex-wrap gap-2.5">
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
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4">
          <p className="text-base font-semibold text-stone-900">
            Time&apos;s up! Did you do it?
          </p>
          <div className="flex flex-wrap gap-2.5">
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
        <div className="flex flex-col gap-3 rounded-2xl border border-teal-200/80 bg-teal-50/70 p-4">
          <p className="flex items-start gap-2 text-base font-semibold text-teal-900">
            <span
              aria-hidden="true"
              className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-700 text-white"
            >
              <CheckIcon className="h-3 w-3" />
            </span>
            <span>{doneMessage}</span>
          </p>
          <div className="flex flex-wrap gap-2.5">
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
