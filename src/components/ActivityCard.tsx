"use client";

import { useEffect, useReducer, useRef, useState, type ReactNode } from "react";

import { ConfettiBurst } from "@/components/ConfettiBurst";
import {
  BookmarkIcon,
  CheckIcon,
  ClockIcon,
  SparklesIcon,
} from "@/components/Icons";
import { useCountdown } from "@/hooks/useCountdown";
import { useHistory } from "@/hooks/useHistory";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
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
const CONFETTI_LIFETIME_MS = 1400;
const DEFAULT_DONE_MESSAGE = "Nice! You did it.";

const primaryButtonClasses =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-primary to-brand-pink px-4 text-sm font-semibold text-on-accent shadow-card transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-lift active:translate-y-0 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

const secondaryButtonClasses =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-line/70 bg-surface/70 px-4 text-sm font-semibold text-ink shadow-sm backdrop-blur-sm transition-transform duration-150 hover:-translate-y-0.5 hover:border-focus/50 hover:bg-surface active:translate-y-0 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

const saveButtonBaseClasses =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-full border px-4 text-sm font-semibold shadow-sm transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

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
  const reducedMotion = usePrefersReducedMotion();
  const [celebrating, setCelebrating] = useState(false);
  const confettiTimer = useRef<number | null>(null);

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

  // Clear a pending confetti timer if the card goes away mid-celebration.
  useEffect(() => {
    return () => {
      if (confettiTimer.current !== null) {
        window.clearTimeout(confettiTimer.current);
      }
    };
  }, []);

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

  function startConfetti() {
    if (reducedMotion) {
      return;
    }
    setCelebrating(true);
    if (confettiTimer.current !== null) {
      window.clearTimeout(confettiTimer.current);
    }
    confettiTimer.current = window.setTimeout(() => {
      setCelebrating(false);
      confettiTimer.current = null;
    }, CONFETTI_LIFETIME_MS);
  }

  function stopConfetti() {
    if (confettiTimer.current !== null) {
      window.clearTimeout(confettiTimer.current);
      confettiTimer.current = null;
    }
    setCelebrating(false);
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
    startConfetti();
  }

  function handleCancel() {
    countdown.reset();
    dispatch("cancel");
    setDoneMessage(DEFAULT_DONE_MESSAGE);
    setAnnouncement("");
    stopConfetti();
  }

  function handleAnother() {
    countdown.reset();
    dispatch("new");
    setDoneMessage(DEFAULT_DONE_MESSAGE);
    setAnnouncement("");
    stopConfetti();
    onAnother();
  }

  return (
    <div className="rounded-3xl bg-gradient-to-br from-primary via-brand-pink to-brand-amber p-px shadow-card transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <article
        data-status={status}
        className="relative flex flex-col gap-4 overflow-hidden rounded-[calc(1.5rem-1px)] bg-surface/70 p-5 backdrop-blur-md sm:p-6"
      >
        {celebrating && !reducedMotion ? <ConfettiBurst /> : null}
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
        <h2 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
          {activity.title}
        </h2>
        <p className="text-[15px] leading-relaxed text-muted">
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
                  ? "border-primary/50 bg-primary/10 text-accent-ink hover:bg-primary/15"
                  : "border-line/70 bg-surface/70 text-ink hover:border-focus/50 hover:bg-surface"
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
            className="flex flex-col gap-4 rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 via-surface/40 to-brand-pink/10 p-4"
          >
            <div className="flex min-h-12 flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-accent-ink">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full motion-reduce:animate-none ${
                    countdown.isPaused ? "bg-muted" : "animate-pulse bg-primary"
                  }`}
                />
                {countdown.isPaused ? "Paused" : "In progress"}
              </span>
              <time
                dateTime={formatIsoDuration(remainingMs)}
                aria-label={`${formatSpokenTime(remainingMs)} remaining`}
                className="font-mono text-3xl font-semibold tracking-tight text-ink tabular-nums"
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
              className="h-2.5 w-full overflow-hidden rounded-full bg-line/60"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-brand-pink transition-[width] duration-500 ease-linear motion-reduce:transition-none"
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
          <div className="flex flex-col gap-3 rounded-2xl border border-brand-amber/45 bg-brand-amber/10 p-4">
            <p className="text-base font-semibold text-ink">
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
          <div className="flex flex-col gap-3 rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 via-surface/40 to-brand-pink/10 p-4">
            <p className="flex items-start gap-2 text-base font-semibold text-ink">
              <span
                aria-hidden="true"
                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-brand-pink text-on-accent"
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
    </div>
  );
}
