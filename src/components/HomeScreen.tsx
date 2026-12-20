"use client";

import Link from "next/link";

import { ActivityCard } from "@/components/ActivityCard";
import { FlameIcon, SlidersIcon, SparklesIcon } from "@/components/Icons";
import { useActivityPicker } from "@/hooks/useActivityPicker";
import { useHistory } from "@/hooks/useHistory";

const primaryButtonClasses =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-primary to-brand-pink px-5 text-base font-semibold text-on-accent shadow-card transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-lift active:translate-y-0 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

const secondaryButtonClasses =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-line/70 bg-surface/70 px-5 text-base font-semibold text-ink shadow-sm backdrop-blur-sm transition-transform duration-150 hover:-translate-y-0.5 hover:border-focus/50 hover:bg-surface active:translate-y-0 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

export function HomeScreen() {
  const { result, pick } = useActivityPicker();
  const { streak } = useHistory();

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <header className="rounded-[2rem] border border-line/50 bg-surface/70 p-6 shadow-card backdrop-blur-md sm:p-8">
        <div className="flex flex-col gap-5">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold tracking-[0.14em] text-accent-ink uppercase">
            <SparklesIcon className="h-3.5 w-3.5" />A small nudge
          </span>

          <div className="flex flex-col gap-2">
            <h1 className="headline-gradient text-4xl font-semibold tracking-tight sm:text-5xl">
              Unbored
            </h1>
            <p className="max-w-md text-lg leading-relaxed text-muted">
              Stop scrolling, start something.
            </p>
          </div>

          {streak.current > 0 ? (
            <div className="inline-flex w-fit flex-wrap items-center gap-x-3 gap-y-1 rounded-full border border-brand-amber/50 bg-brand-amber/15 px-3.5 py-1.5 text-sm shadow-sm">
              <span className="inline-flex items-center gap-1.5 font-semibold text-streak-ink">
                <FlameIcon className="h-4 w-4 text-brand-amber" />
                {streak.current}-day streak
              </span>
              <span
                aria-hidden="true"
                className="hidden h-1 w-1 rounded-full bg-brand-amber/70 sm:block"
              />
              <span className="text-muted">{streak.doneToday} done today</span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => pick()}
              className={primaryButtonClasses}
            >
              <SparklesIcon className="h-5 w-5" />
              Surprise me
            </button>
            <Link href="/pick" className={secondaryButtonClasses}>
              <SlidersIcon className="h-5 w-5" />
              Help me pick
            </Link>
          </div>
        </div>
      </header>

      <section
        aria-label="Suggested activity"
        aria-live="polite"
        className="flex flex-col gap-3"
      >
        {result ? (
          <ActivityCard
            key={result.activity.id}
            activity={result.activity}
            onAnother={() => pick()}
          />
        ) : (
          <div className="flex flex-col items-start gap-4 rounded-3xl border border-dashed border-line/70 bg-surface/70 p-6 backdrop-blur-md">
            <span
              aria-hidden="true"
              className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/15 to-brand-pink/15 text-accent-ink shadow-sm"
            >
              <SparklesIcon className="h-5 w-5" />
            </span>
            <div className="flex flex-col gap-1">
              <p className="leading-relaxed text-muted">
                Press Surprise me and we will hand you something to do.
              </p>
              <p className="text-sm text-muted">
                One idea, one timer, no feed to scroll.
              </p>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
