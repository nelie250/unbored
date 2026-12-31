"use client";

import Link from "next/link";
import { useState } from "react";

import { ActivityCard } from "@/components/ActivityCard";
import { ActivityDeck } from "@/components/ActivityDeck";
import { MoodFace } from "@/components/MoodFace";
import { WeekPanel } from "@/components/WeekPanel";
import { DailyFeature } from "@/components/daily/DailyFeature";
import { QuickGames } from "@/components/games/QuickGames";
import {
  containerClasses,
  mainProps,
  primaryActionClasses,
  secondaryButtonClasses,
} from "@/components/ui";
import { useActivityPicker } from "@/hooks/useActivityPicker";
import { useHistory } from "@/hooks/useHistory";
import { useToday } from "@/hooks/useToday";
import { formatLongDay } from "@/lib/calendar";

export function HomeScreen() {
  const { result, pick } = useActivityPicker();
  const { streak } = useHistory();
  const today = useToday();
  // "Surprise me" stays on the page and keeps focus; the card's buttons do not.
  const [fromCard, setFromCard] = useState(false);

  function handleSurprise() {
    setFromCard(false);
    pick();
  }

  function handleAnother() {
    setFromCard(true);
    pick();
  }

  return (
    <main
      {...mainProps}
      // From `lg` up: what to do on the left, the puzzle and the week beside it.
      className={`${containerClasses} gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_17rem] lg:content-start lg:gap-5 lg:py-8 xl:grid-cols-[minmax(0,1fr)_21rem]`}
    >
      <header>
        <h1 className="text-6xl font-extrabold tracking-tighter text-ink sm:text-8xl lg:sr-only">
          <span className="sr-only">Unbored</span>
          {/* The "o" is bored until there is something to do. */}
          <span aria-hidden="true" className="inline-flex items-baseline">
            Unb
            <MoodFace
              key={result ? "happy" : "bored"}
              face={result ? "happy" : "bored"}
              className="face-pop mx-[0.03em] h-[0.6em] w-[0.6em] translate-y-[0.05em]"
            />
            red
          </span>
        </h1>
        <div className="hidden lg:block">
          {/* Its line is there before the device has told us its date. */}
          <p className="min-h-6 text-base text-muted">
            {today === null ? null : formatLongDay(today)}
          </p>
          <h2 className="text-3xl font-extrabold tracking-tight text-ink">
            What do you feel like doing?
          </h2>
        </div>
      </header>

      <div className="-mt-4 flex flex-col gap-8 lg:row-start-2 lg:mt-0 lg:gap-6 lg:rounded-3xl lg:border lg:border-line lg:bg-surface lg:p-5 xl:p-8">
        <div className="flex flex-col gap-6">
          <div className="lg:flex lg:flex-col lg:gap-2">
            <p className="text-xl text-muted sm:text-2xl lg:font-bold lg:tracking-tight lg:text-ink">
              Stop scrolling, start something.
            </p>
            <p className="hidden text-base text-muted lg:block">
              Surprise me gives you one thing to do right now.
            </p>
          </div>

          {/* On a desktop this is in "This week". */}
          {streak.current > 0 ? (
            <div className="flex flex-wrap items-center gap-3 text-base lg:hidden">
              <span className="inline-flex items-center gap-2 font-semibold text-streak-ink">
                <span className="whitespace-nowrap">
                  {streak.current}-day streak
                </span>
              </span>
              <span className="text-muted">{streak.doneToday} done today</span>
            </div>
          ) : null}

          <div className="flex flex-col gap-4 sm:flex-row lg:flex-wrap lg:items-center lg:gap-2 xl:gap-3">
            <button
              type="button"
              onClick={handleSurprise}
              className={`${primaryActionClasses} w-full sm:w-auto lg:px-5! xl:px-8!`}
            >
              Surprise me
            </button>
            <Link
              href="/pick"
              className={`${secondaryButtonClasses} min-h-16 w-full sm:w-auto lg:px-4! xl:px-5!`}
            >
              Help me pick
            </Link>
            <Link
              href="/unwind"
              className={`${secondaryButtonClasses} min-h-16 w-full sm:w-auto lg:px-4! xl:px-5!`}
            >
              Unwind
            </Link>
          </div>
        </div>

        <section
          aria-label="Suggested activity"
          aria-live="polite"
          className="flex flex-col gap-4 lg:flex-1"
        >
          {result ? (
            <ActivityCard
              key={result.activity.id}
              activity={result.activity}
              onAnother={handleAnother}
              focusOnMount={fromCard}
            />
          ) : (
            <>
              <ActivityDeck />
              <p className="text-center text-base leading-relaxed text-muted lg:hidden">
                Press Surprise me to get an activity.
              </p>
            </>
          )}
        </section>
      </div>

      {/* At the top on the right, but reached after "Surprise me". */}
      <Link
        href="/pick"
        className={`${secondaryButtonClasses} hidden! lg:col-start-2 lg:row-start-1 lg:inline-flex! lg:self-end lg:justify-self-end`}
      >
        Answer a few questions
      </Link>

      <div className="flex flex-col lg:col-start-2 lg:row-start-2 lg:gap-5">
        <DailyFeature layout="home" />
        <div className="hidden lg:block">
          <WeekPanel />
        </div>
      </div>

      <div className="hidden lg:col-span-2 lg:block">
        <QuickGames />
      </div>
    </main>
  );
}
