"use client";

import Link from "next/link";

import { ActivityCard } from "@/components/ActivityCard";
import { useActivityPicker } from "@/hooks/useActivityPicker";

const primaryButtonClasses =
  "inline-flex min-h-12 items-center justify-center rounded-xl bg-teal-700 px-5 text-base font-medium text-white transition-colors hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-50 focus-visible:outline-none";

const secondaryButtonClasses =
  "inline-flex min-h-12 items-center justify-center rounded-xl border border-stone-300 bg-white px-5 text-base font-medium text-stone-900 transition-colors hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-50 focus-visible:outline-none";

const smallSecondaryButtonClasses =
  "inline-flex min-h-10 items-center justify-center rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-stone-900 transition-colors hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none";

export function HomeScreen() {
  const { result, pick } = useActivityPicker();

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-10 sm:max-w-lg sm:px-6 sm:py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
          Unbored
        </h1>
        <p className="text-lg text-stone-600">
          Stop scrolling, start something.
        </p>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => pick()}
          className={`${primaryButtonClasses} sm:flex-1`}
        >
          Surprise me
        </button>
        <Link href="/pick" className={`${secondaryButtonClasses} sm:flex-1`}>
          Help me pick
        </Link>
      </div>

      <section
        aria-label="Suggested activity"
        aria-live="polite"
        className="flex flex-col gap-3"
      >
        {result ? (
          <ActivityCard activity={result.activity}>
            <button
              type="button"
              onClick={() => pick()}
              className={smallSecondaryButtonClasses}
            >
              Try another
            </button>
          </ActivityCard>
        ) : (
          <p className="text-stone-600">
            Press Surprise me and we will hand you something to do.
          </p>
        )}
      </section>
    </main>
  );
}
