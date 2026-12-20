"use client";

import Link from "next/link";

import { ActivityCard } from "@/components/ActivityCard";
import { FlameIcon, SlidersIcon, SparklesIcon } from "@/components/Icons";
import { useActivityPicker } from "@/hooks/useActivityPicker";
import { useHistory } from "@/hooks/useHistory";

const primaryButtonClasses =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-teal-700 to-teal-800 px-5 text-base font-semibold text-white shadow-lg shadow-teal-900/25 transition-all duration-150 hover:-translate-y-0.5 hover:from-teal-800 hover:to-teal-900 active:translate-y-0 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-50 focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

const secondaryButtonClasses =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-stone-300/80 bg-white/80 px-5 text-base font-semibold text-stone-800 shadow-sm shadow-stone-900/5 backdrop-blur transition-all duration-150 hover:-translate-y-0.5 hover:border-stone-400 hover:bg-white active:translate-y-0 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-50 focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

export function HomeScreen() {
  const { result, pick } = useActivityPicker();
  const { streak } = useHistory();

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <header className="relative overflow-hidden rounded-[2rem] border border-white/70 bg-white/75 p-6 shadow-xl ring-1 shadow-stone-900/[0.06] ring-stone-900/[0.03] backdrop-blur-md sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-20 h-56 w-56 rounded-full bg-teal-300/40 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-20 h-56 w-56 rounded-full bg-amber-300/30 blur-3xl"
        />

        <div className="relative flex flex-col gap-5">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-teal-200/80 bg-teal-50/80 px-3 py-1 text-xs font-semibold tracking-[0.14em] text-teal-800 uppercase">
            <SparklesIcon className="h-3.5 w-3.5" />A small nudge
          </span>

          <div className="flex flex-col gap-2">
            <h1 className="text-4xl font-semibold tracking-tight text-stone-950 sm:text-5xl">
              Unbored
            </h1>
            <p className="max-w-md text-lg leading-relaxed text-stone-600">
              Stop scrolling, start something.
            </p>
          </div>

          {streak.current > 0 ? (
            <div className="inline-flex w-fit flex-wrap items-center gap-x-3 gap-y-1 rounded-full border border-teal-200/80 bg-teal-50/80 px-3.5 py-1.5 text-sm shadow-sm shadow-teal-900/5">
              <span className="inline-flex items-center gap-1.5 font-semibold text-teal-800">
                <FlameIcon className="h-4 w-4 text-teal-700" />
                {streak.current}-day streak
              </span>
              <span
                aria-hidden="true"
                className="hidden h-1 w-1 rounded-full bg-teal-300 sm:block"
              />
              <span className="text-stone-600">
                {streak.doneToday} done today
              </span>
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
          <div className="flex flex-col items-start gap-4 rounded-3xl border border-dashed border-stone-300/80 bg-white/60 p-6 backdrop-blur-sm">
            <span
              aria-hidden="true"
              className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-50 to-teal-100/70 text-teal-700 shadow-sm shadow-teal-900/5"
            >
              <SparklesIcon className="h-5 w-5" />
            </span>
            <div className="flex flex-col gap-1">
              <p className="leading-relaxed text-stone-700">
                Press Surprise me and we will hand you something to do.
              </p>
              <p className="text-sm text-stone-600">
                One idea, one timer, no feed to scroll.
              </p>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
