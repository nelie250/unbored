"use client";

import Link from "next/link";
import { useState } from "react";

import { ActivityCard } from "@/components/ActivityCard";
import { ActivityDeck } from "@/components/ActivityDeck";
import {
  FlameIcon,
  FlowerIcon,
  SlidersIcon,
  SparklesIcon,
} from "@/components/Icons";
import { MoodFace } from "@/components/MoodFace";
import { DailyFeature } from "@/components/daily/DailyFeature";
import {
  containerClasses,
  mainProps,
  primaryActionClasses,
  secondaryButtonClasses,
} from "@/components/ui";
import { useActivityPicker } from "@/hooks/useActivityPicker";
import { useHistory } from "@/hooks/useHistory";

export function HomeScreen() {
  const { result, pick } = useActivityPicker();
  const { streak } = useHistory();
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
    <main {...mainProps} className={`${containerClasses} gap-8`}>
      <header className="flex flex-col gap-6">
        <div className="flex flex-col gap-4">
          <h1 className="text-6xl font-extrabold tracking-tighter text-ink sm:text-8xl">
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
          <p className="text-xl text-muted sm:text-2xl">
            Stop scrolling, start something.
          </p>
        </div>

        {streak.current > 0 ? (
          <div className="flex flex-wrap items-center gap-3 text-base">
            <span className="inline-flex items-center gap-2 font-semibold text-streak-ink">
              <FlameIcon className="h-4 w-4 text-brand-amber" />
              <span className="whitespace-nowrap">
                {streak.current}-day streak
              </span>
            </span>
            <span className="text-muted">{streak.doneToday} done today</span>
          </div>
        ) : null}

        <div className="flex flex-col gap-4 sm:flex-row">
          <button
            type="button"
            onClick={handleSurprise}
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
          <Link
            href="/unwind"
            className={`${secondaryButtonClasses} min-h-16 w-full sm:w-auto`}
          >
            <FlowerIcon className="h-4 w-4" />
            Unwind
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
            onAnother={handleAnother}
            focusOnMount={fromCard}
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

      <DailyFeature layout="home" />
    </main>
  );
}
