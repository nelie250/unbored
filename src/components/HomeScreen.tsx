"use client";

import Link from "next/link";

import { ActivityCard } from "@/components/ActivityCard";
import { FlameIcon, SlidersIcon, SparklesIcon } from "@/components/Icons";
import { useActivityPicker } from "@/hooks/useActivityPicker";
import { useHistory } from "@/hooks/useHistory";

const primaryButtonClasses =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-teal-700 px-5 text-base font-semibold text-white shadow-lg shadow-teal-800/20 transition-all duration-150 hover:-translate-y-0.5 hover:bg-teal-800 active:translate-y-0 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-50 focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

const secondaryButtonClasses =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-stone-300 bg-white px-5 text-base font-semibold text-stone-800 shadow-sm shadow-stone-900/5 transition-all duration-150 hover:-translate-y-0.5 hover:border-stone-400 hover:bg-stone-50 active:translate-y-0 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-50 focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

export function HomeScreen() {
  const { result, pick } = useActivityPicker();
  const { streak } = useHistory();

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <header className="flex flex-col gap-3">
        <h1 className="text-4xl font-semibold tracking-tight text-stone-950 sm:text-5xl">
          Unbored
        </h1>
        <p className="max-w-md text-lg leading-relaxed text-stone-600">
          Stop scrolling, start something.
        </p>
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
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
          <div className="flex flex-col items-start gap-3 rounded-3xl border border-dashed border-stone-300 bg-white/50 p-6 text-stone-600">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-50 text-teal-700"
            >
              <SparklesIcon className="h-5 w-5" />
            </span>
            <p className="leading-relaxed">
              Press Surprise me and we will hand you something to do.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
