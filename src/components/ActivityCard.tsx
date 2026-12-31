"use client";

import Link from "next/link";
import { useEffect, useReducer, useRef, useState, type ReactNode } from "react";

import {
  ActivityTip,
  StepChecklist,
  StepsPreview,
} from "@/components/ActivitySteps";
import { CategoryArt } from "@/components/CategoryArt";
import { ConfettiBurst } from "@/components/ConfettiBurst";
import { CheckIcon } from "@/components/Icons";
import {
  cardClasses,
  focusTargetClasses,
  secondaryButtonClasses,
  solidButtonClasses,
} from "@/components/ui";
import { useCountdown } from "@/hooks/useCountdown";
import { useHistory } from "@/hooks/useHistory";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useSavedActivities } from "@/hooks/useSavedActivities";
import { CATEGORY_LABELS } from "@/lib/categories";
import { cardStatusReducer } from "@/lib/cardState";
import { allStepsDone, toggleStep } from "@/lib/checklist";
import { gameHref } from "@/lib/games/catalog";
import { ENERGY_LABELS, PLACE_LABELS } from "@/lib/labels";
import { formatStreakMessage } from "@/lib/streak";
import { tipBeforeAccepting } from "@/lib/tips";
import {
  formatIsoDuration,
  formatSpokenTime,
  formatTime,
  wholeMinutes,
} from "@/lib/timer";
import type { Activity } from "@/types/activity";

export { CATEGORY_LABELS };

const ADD_TIME_MINUTES = 5;
const CONFETTI_LIFETIME_MS = 1400;
const DEFAULT_DONE_MESSAGE = "Nice! You did it.";

const chipClasses =
  "inline-flex items-center rounded-full bg-chip px-3 py-1 text-sm font-medium text-ink";
/** An outline, so it never hides the focus ring. */
const readyClasses = "outline-2 outline-offset-4 outline-primary";

/** What to focus once the button that was just pressed has gone. */
type FocusTarget = "title" | "accept" | "steps" | "pause" | "done";

export interface ActivityCardProps {
  activity: Activity;
  /** Picks a fresh activity (Skip and "Show me another"). */
  onAnother: () => void;
  /**
   * Moves focus to the title when the card appears. Set it when the button
   * that opened this card has gone, such as Skip on the previous card.
   */
  focusOnMount?: boolean;
  /** Extra buttons shown next to the suggested-state actions. */
  extraActions?: ReactNode;
  /** For a narrow column on a desktop; other screens are not affected. */
  compact?: boolean;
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
  focusOnMount = false,
  extraActions,
  compact = false,
}: ActivityCardProps) {
  const [status, dispatch] = useReducer(cardStatusReducer, "suggested");
  const [announcement, setAnnouncement] = useState("");
  const [doneMessage, setDoneMessage] = useState(DEFAULT_DONE_MESSAGE);
  const [tickedSteps, setTickedSteps] = useState<number[]>([]);
  const stepsDone = allStepsDone(tickedSteps, activity.steps.length);
  const earlyTip = tipBeforeAccepting(activity);
  const countdown = useCountdown({ minutes: activity.minutes });
  const { addEntry } = useHistory();
  const { isSaved, toggleSaved } = useSavedActivities();
  const saved = isSaved(activity.id);
  const reducedMotion = usePrefersReducedMotion();
  const [celebrating, setCelebrating] = useState(false);
  const confettiTimer = useRef<number | null>(null);

  const titleRef = useRef<HTMLHeadingElement>(null);
  const acceptRef = useRef<HTMLButtonElement>(null);
  const stepsRef = useRef<HTMLHeadingElement>(null);
  const pauseRef = useRef<HTMLButtonElement>(null);
  const finishRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef<HTMLParagraphElement>(null);
  const pauseHasFocus = useRef(false);
  const nextFocus = useRef<FocusTarget | null>(focusOnMount ? "title" : null);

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

  // Buttons disappear as the status changes. Without this, keyboard users
  // would be sent back to the top of the page after every press.
  useEffect(() => {
    const target = nextFocus.current;
    if (target === null) {
      return;
    }
    nextFocus.current = null;
    const refs = {
      title: titleRef,
      accept: acceptRef,
      steps: stepsRef,
      pause: pauseRef,
      done: doneRef,
    };
    refs[target].current?.focus();
  });

  // Pause also goes when time runs out; only move focus if it was there.
  useEffect(() => {
    if (timeUp && pauseHasFocus.current) {
      pauseHasFocus.current = false;
      finishRef.current?.focus();
    }
  }, [timeUp]);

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
    setTickedSteps([]);
    dispatch("accept");
    nextFocus.current = "steps";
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
    nextFocus.current = "pause";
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
    const minutesSpent = wholeMinutes(elapsedMs);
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
    nextFocus.current = "done";
    setAnnouncement("");
    startConfetti();
  }

  function handleCancel() {
    countdown.reset();
    dispatch("cancel");
    nextFocus.current = "accept";
    setDoneMessage(DEFAULT_DONE_MESSAGE);
    setAnnouncement("");
    stopConfetti();
  }

  function handleAnother() {
    countdown.reset();
    dispatch("new");
    nextFocus.current = "title";
    setTickedSteps([]);
    setDoneMessage(DEFAULT_DONE_MESSAGE);
    setAnnouncement("");
    stopConfetti();
    onAnother();
  }

  return (
    <article
      data-status={status}
      data-tone={activity.category}
      className={`${cardClasses} ${compact ? "lg:gap-3! lg:p-5!" : ""}`}
    >
      {celebrating && !reducedMotion ? <ConfettiBurst /> : null}
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <span className="inline-flex items-center gap-2 font-semibold text-accent-ink">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-primary"
            />
            {CATEGORY_LABELS[activity.category]}
          </span>
          <span className="inline-flex items-center gap-2 text-muted">
            {activity.minutes}&nbsp;min
          </span>
        </div>
        <CategoryArt
          category={activity.category}
          className={`h-14 w-14 shrink-0 sm:h-18 sm:w-18 ${compact ? "lg:h-10 lg:w-10" : "lg:h-14 lg:w-14"}`}
        />
      </div>
      <h2
        ref={titleRef}
        tabIndex={-1}
        className={`text-3xl leading-tight font-extrabold tracking-tight text-ink sm:text-4xl lg:text-2xl ${focusTargetClasses}`}
      >
        {activity.title}
      </h2>
      <p className="text-base leading-relaxed text-muted">
        {activity.description}
      </p>
      <ul
        role="list"
        aria-label="Place and energy"
        className="flex flex-wrap gap-2"
      >
        <li className={chipClasses}>{PLACE_LABELS[activity.place]}</li>
        <li className={chipClasses}>{ENERGY_LABELS[activity.energy]}</li>
      </ul>
      {status === "suggested" ? (
        <StepsPreview steps={activity.steps} compact={compact} />
      ) : null}
      {status === "suggested" && earlyTip ? (
        <ActivityTip tip={earlyTip} />
      ) : null}

      <p
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {liveMessage}
      </p>

      {status === "suggested" ? (
        <div
          className={`flex flex-wrap items-center gap-4 pt-2 ${compact ? "lg:gap-2 lg:pt-0" : ""}`}
        >
          {activity.play ? (
            // A game keeps its own time and records itself when it is finished.
            <Link
              href={gameHref({ id: activity.play })}
              className={solidButtonClasses}
            >
              Play now
            </Link>
          ) : (
            <button
              ref={acceptRef}
              type="button"
              onClick={handleAccept}
              className={solidButtonClasses}
            >
              Let&apos;s do it
            </button>
          )}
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
            // Wide enough for the check, so nothing moves.
            className={`${saved ? solidButtonClasses : secondaryButtonClasses} min-w-28`}
          >
            {saved ? <CheckIcon data-check className="h-4 w-4" /> : null}
            Save
          </button>
          {extraActions}
        </div>
      ) : null}

      {inProgress ? (
        // aria-live="off" keeps the once-a-second time from being announced;
        // the status region above handles start/pause/resume/time's up, and the
        // checklist announces its own progress.
        <div
          aria-live="off"
          className="flex flex-col gap-6 border-t border-line pt-6"
        >
          {timeUp ? (
            <p className="text-base font-semibold text-ink">
              Time&apos;s up! Did you do it?
            </p>
          ) : (
            <>
              <div className="flex min-h-12 flex-wrap items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 text-base font-semibold text-accent-ink">
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full motion-reduce:animate-none ${
                      countdown.isPaused
                        ? "bg-muted"
                        : "animate-pulse bg-primary"
                    }`}
                  />
                  {countdown.isPaused ? "Paused" : "In progress"}
                </span>
                <time
                  dateTime={formatIsoDuration(remainingMs)}
                  aria-label={`${formatSpokenTime(remainingMs)} remaining`}
                  className="font-mono text-5xl font-bold tracking-tight text-ink tabular-nums"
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
                className="h-2 w-full overflow-hidden rounded-full bg-surface/60"
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-500 ease-linear motion-reduce:transition-none"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </>
          )}
          <StepChecklist
            steps={activity.steps}
            ticked={tickedSteps}
            onToggle={(index) =>
              setTickedSteps((current) => toggleStep(current, index))
            }
            tip={activity.tip}
            headingRef={stepsRef}
          />
          <div className="flex flex-wrap gap-4">
            {timeUp ? null : (
              <button
                ref={pauseRef}
                type="button"
                onClick={countdown.isPaused ? handleResume : handlePause}
                onFocus={() => {
                  pauseHasFocus.current = true;
                }}
                onBlur={() => {
                  pauseHasFocus.current = false;
                }}
                className={secondaryButtonClasses}
              >
                {countdown.isPaused ? "Resume" : "Pause"}
              </button>
            )}
            {/* Ticking every step only highlights this button; finishing stays
                a choice. It stays mounted when time runs out, keeping focus. */}
            <button
              ref={finishRef}
              type="button"
              data-ready={stepsDone}
              onClick={handleFinish}
              className={`${solidButtonClasses} ${stepsDone ? readyClasses : ""}`}
            >
              {stepsDone ? <CheckIcon className="h-4 w-4" /> : null}I did it
            </button>
            {timeUp ? (
              <button
                type="button"
                onClick={handleAddFiveMinutes}
                className={secondaryButtonClasses}
              >
                <span className="whitespace-nowrap">Add 5 minutes</span>
              </button>
            ) : null}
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
        <div className="flex flex-col gap-4 border-t border-line pt-6">
          <p
            ref={doneRef}
            tabIndex={-1}
            className={`flex items-start gap-4 text-base font-semibold text-ink ${focusTargetClasses}`}
          >
            <span
              aria-hidden="true"
              className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-on-accent"
            >
              <CheckIcon className="h-4 w-4" />
            </span>
            <span>{doneMessage}</span>
          </p>
          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              onClick={handleAnother}
              className={solidButtonClasses}
            >
              Show me another
            </button>
          </div>
        </div>
      ) : null}
    </article>
  );
}
