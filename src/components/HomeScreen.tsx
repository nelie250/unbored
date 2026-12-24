"use client";

import Link from "next/link";

import { ActivityCard } from "@/components/ActivityCard";
import { ActivityDeck } from "@/components/ActivityDeck";
import { FlameIcon, SlidersIcon, SparklesIcon } from "@/components/Icons";
import {
  containerClasses,
  primaryActionClasses,
  secondaryButtonClasses,
} from "@/components/ui";
import { useActivityPicker } from "@/hooks/useActivityPicker";
import { useHistory } from "@/hooks/useHistory";

export function HomeScreen() {
  const { result, pick } = useActivityPicker();
  const { streak } = useHistory();

  return (
    <main className={`${containerClasses} gap-8`}>
      <header className="flex flex-col gap-6">
        <div className="flex flex-col gap-4">
          <h1 className="text-6xl font-extrabold tracking-tighter text-ink sm:text-8xl">
            Unbored
          </h1>
          <p className="text-xl text-muted sm:text-2xl">
            Stop scrolling, start something.
          </p>
        </div>

        {streak.current > 0 ? (
          <div className="flex flex-wrap items-center gap-3 text-base">
            <span className="inline-flex items-center gap-2 font-semibold text-streak-ink">
              <FlameIcon className="h-4 w-4 text-brand-amber" />
              {streak.current}-day streak
            </span>
            <span className="text-muted">{streak.doneToday} done today</span>
          </div>
        ) : null}

        <div className="flex flex-col gap-4 sm:flex-row">
          <button
            type="button"
            onClick={() => pick()}
            className={`${primaryActionClasses} w-full sm:w-auto`}
          >
            <SparklesIcon className="h-4 w-4" />
            Surprise me
          </button>
          <Link
            href="/pick"
            className={`${secondaryButtonClasses} min-h-16 w-full sm:w-auto`}
          >
            <SlidersIcon className="h-4 w-4" />
            Help me pick
          </Link>
        </div>
      </header>

      <section
        aria-label="Suggested activity"
        aria-live="polite"
        className="flex flex-col gap-4"
      >
        {result ? (
          <ActivityCard
            key={result.activity.id}
            activity={result.activity}
            onAnother={() => pick()}
          />
        ) : (
          <>
            <ActivityDeck />
            <p className="text-center text-base leading-relaxed text-muted">
              Press Surprise me and we will hand you something to do.
            </p>
          </>
        )}
      </section>
    </main>
  );
}
