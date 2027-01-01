"use client";

import Link from "next/link";
import { useState } from "react";

import { ActivityCard } from "@/components/ActivityCard";
import { ActivityDeck } from "@/components/ActivityDeck";
import { BoredomMeter } from "@/components/BoredomMeter";
import { Highlight } from "@/components/Highlight";
import { GearIcon } from "@/components/Icons";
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
import { formatDayWithWeekday, formatLongDay } from "@/lib/calendar";
import type { Activity } from "@/types/activity";

export function HomeScreen() {
  const { result, pick, show } = useActivityPicker();
  const today = useToday();
  // "Surprise me" stays on the page and keeps focus. The buttons on the deck and
  // on an activity go away.
  const [fromCard, setFromCard] = useState(false);

  function handleSurprise() {
    setFromCard(false);
    pick();
  }

  function handleAnother() {
    setFromCard(true);
    pick();
  }

  function handleOpen(activity: Activity) {
    setFromCard(true);
    show(activity);
  }

  return (
    <main
      {...mainProps}
      className={`${containerClasses} gap-6 max-sm:gap-3 max-sm:py-2.5 lg:gap-8 lg:py-8 tall:gap-5 tall:py-4`}
    >
      <div className="flex items-end justify-between gap-8">
        <header className="flex flex-col gap-2 max-sm:w-full max-sm:gap-1 tall:gap-1.5">
          <div className="flex flex-wrap items-baseline gap-x-4 max-sm:items-center max-sm:justify-between">
            {/* From `sm` to `lg` it is in the row at the top. */}
            <p className="text-3xl sm:max-lg:hidden">
              <Logo happy={result !== null} />
            </p>
            {/* Phones have no room for it in the tab bar. */}
            <Link
              href="/settings"
              aria-label="Settings"
              title="Settings"
              className="flex h-11 w-11 items-center justify-center rounded-xl border-[2.5px] border-edge bg-surface text-ink shadow-hard-sm transition-transform duration-150 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none active:translate-y-0.5 active:shadow-none motion-reduce:transition-none motion-reduce:active:translate-y-0 sm:hidden"
            >
              <GearIcon className="h-6 w-6" />
            </Link>
            {/* Its line is there before the device has told us its date. */}
            <p className="hidden min-h-5 font-mono text-sm font-bold tracking-wider text-muted uppercase sm:block">
              {today === null ? null : formatLongDay(today)}
            </p>
          </div>
          {/* The boredom meter in words. It is a joke too. */}
          <p className="min-h-4 font-mono text-xs font-bold tracking-wider text-muted uppercase sm:hidden">
            {today === null ? null : `${formatDayWithWeekday(today)} · `}
            Boredom: {result === null ? "high" : "low"}
          </p>
          <h1
            className={`${pageTitleClasses} max-sm:text-3xl tall:text-[2rem]`}
          >
            Bored? <Highlight>Draw a card.</Highlight>
          </h1>
        </header>
        <div className="hidden w-72 shrink-0 lg:block">
          <BoredomMeter bored={result === null} />
        </div>
      </div>

      <div className="contents sm:flex sm:flex-col sm:gap-6 xl:grid xl:grid-cols-[minmax(0,1fr)_21rem] xl:items-start">
        {/* On phones: the button beside the deck, the links, then the activity,
            which leaves the button and the links where they are. */}
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-[28px] border-[2.5px] border-outline bg-forest p-3 shadow-lift forest sm:flex sm:flex-col sm:items-stretch sm:gap-8 sm:p-8 md:grid md:grid-cols-[14rem_minmax(0,1fr)] md:items-start tall:gap-4 tall:p-4">
          <div className="contents sm:flex sm:flex-col sm:items-center sm:gap-6 md:items-start">
            <button
              type="button"
              onClick={handleSurprise}
              className={roundActionClasses}
            >
              Surprise me
            </button>
            <p
              className={`text-lg leading-6 font-medium text-ink sm:pt-2 sm:text-center md:text-left ${result ? "" : "max-sm:hidden"}`}
            >
              Stop scrolling, start something.
            </p>
            <div className="col-span-2 row-start-2 grid w-full grid-cols-2 gap-3 pt-1 sm:flex sm:flex-wrap sm:justify-center sm:pt-0 md:flex-col md:items-start">
              <Link
                href="/pick"
                className={`${paleButtonClasses} bg-art-paper max-sm:min-h-11 max-sm:px-3`}
              >
                Help me pick
              </Link>
              <Link
                href="/unwind"
                data-tone="relax"
                className={`${paleButtonClasses} bg-tone max-sm:min-h-11 max-sm:px-3`}
              >
                Unwind
              </Link>
            </div>
          </div>

          <section
            aria-label="Suggested activity"
            aria-live="polite"
            className={`flex min-w-0 flex-col gap-4 ${result ? "max-sm:col-span-2 max-sm:row-start-3" : "max-sm:col-start-2 max-sm:row-start-1"}`}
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
                <ActivityDeck onOpen={handleOpen} />
                <p className="text-center text-base leading-relaxed text-muted max-sm:sr-only">
                  Press Surprise me or open a card.
                </p>
              </>
            )}
          </section>
        </div>

        <div className="contents sm:grid sm:gap-6 md:grid-cols-2 xl:grid-cols-1">
          <DailyFeature layout="home" />
          {/* Last on phones, after what can be gone on with. It has nothing to
              focus, so the order still holds. */}
          <div className="max-sm:order-2">
            <StampCard />
          </div>
        </div>
      </div>

      <div className="empty:hidden max-sm:order-1">
        <PickUp />
      </div>

      {/* Phones have Play in the tab bar. */}
      <div className="hidden sm:block">
        <GameShelf />
      </div>
    </main>
  );
}
