"use client";

import Link from "next/link";
import { useState } from "react";

import { ActivityCard } from "@/components/ActivityCard";
import { ActivityDeck } from "@/components/ActivityDeck";
import { BoredomMeter } from "@/components/BoredomMeter";
import { Highlight } from "@/components/Highlight";
import { Logo } from "@/components/Logo";
import { PickUp } from "@/components/PickUp";
import { StampCard } from "@/components/StampCard";
import { DailyFeature } from "@/components/daily/DailyFeature";
import { GameShelf } from "@/components/games/GameShelf";
import {
  containerClasses,
  mainProps,
  pageTitleClasses,
  paleButtonClasses,
  roundActionClasses,
} from "@/components/ui";
import { useActivityPicker } from "@/hooks/useActivityPicker";
import { useToday } from "@/hooks/useToday";
import { formatLongDay } from "@/lib/calendar";

export function HomeScreen() {
  const { result, pick } = useActivityPicker();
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
      className={`${containerClasses} gap-6 lg:gap-8 lg:py-8`}
    >
      <div className="flex items-end justify-between gap-8">
        <header className="flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline gap-x-4">
            {/* From `sm` to `lg` it is in the row at the top. */}
            <p className="text-3xl sm:max-lg:hidden">
              <Logo happy={result !== null} />
            </p>
            {/* Its line is there before the device has told us its date. */}
            <p className="min-h-5 font-mono text-xs font-bold tracking-wider text-muted uppercase sm:text-sm">
              {today === null ? null : formatLongDay(today)}
            </p>
          </div>
          <h1 className={pageTitleClasses}>
            Bored? <Highlight>Draw a card.</Highlight>
          </h1>
        </header>
        <div className="hidden w-72 shrink-0 lg:block">
          <BoredomMeter bored={result === null} />
        </div>
      </div>

      <div className="flex flex-col gap-6 xl:grid xl:grid-cols-[minmax(0,1fr)_21rem] xl:items-start">
        <div className="flex flex-col gap-6 rounded-[28px] border-[2.5px] border-outline bg-forest p-5 shadow-lift forest sm:gap-8 sm:p-8 md:grid md:grid-cols-[14rem_minmax(0,1fr)] md:items-start">
          <div className="flex flex-col items-center gap-4 sm:gap-6 md:items-start">
            <button
              type="button"
              onClick={handleSurprise}
              className={roundActionClasses}
            >
              Surprise me
            </button>
            <p className="pt-2 text-center text-lg leading-6 font-medium text-ink md:text-left">
              Stop scrolling, start something.
            </p>
            <div className="flex w-full flex-wrap justify-center gap-3 md:flex-col md:items-start">
              <Link
                href="/pick"
                className={`${paleButtonClasses} bg-art-paper max-sm:px-5`}
              >
                Help me pick
              </Link>
              <Link
                href="/unwind"
                data-tone="relax"
                className={`${paleButtonClasses} bg-tone max-sm:px-5`}
              >
                Unwind
              </Link>
            </div>
          </div>

          <section
            aria-label="Suggested activity"
            aria-live="polite"
            className="flex min-w-0 flex-col gap-4"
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
                  Press Surprise me to get an activity.
                </p>
              </>
            )}
          </section>
        </div>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-1">
          <DailyFeature layout="home" />
          <StampCard />
        </div>
      </div>

      <PickUp />

      {/* Phones have Play in the tab bar. */}
      <div className="hidden sm:block">
        <GameShelf />
      </div>
    </main>
  );
}
