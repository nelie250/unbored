"use client";

import Link from "next/link";

import { solidButtonClasses } from "@/components/ui";
import { useDailyRecords } from "@/hooks/useDailyRecords";
import { useToday } from "@/hooks/useToday";
import { dailyPuzzleFor, dailyStreak, isDayDone } from "@/lib/daily";
import { gameByKey } from "@/lib/games/catalog";

/** The way to today's puzzle, on Home. Play has the larger `DailyFeature`. */
export function DailyCard() {
  // Null until the device has told us its date, so the first text fits any day.
  const today = useToday();
  const { records } = useDailyRecords();
  const done = today !== null && isDayDone(records, today);
  const streak = today === null ? 0 : dailyStreak(records, today).current;
  const status =
    today === null
      ? "A new one every day"
      : done
        ? "Done today"
        : gameByKey(dailyPuzzleFor(today).game).name;

  return (
    <section
      aria-labelledby="daily-card"
      data-tone="move"
      className="tone-card flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-3xl bg-tone px-5 py-4 shadow-card sm:p-6"
    >
      <div className="flex min-w-0 flex-col sm:gap-1">
        <h2
          id="daily-card"
          className="text-xl font-bold tracking-tight text-ink sm:text-2xl"
        >
          Today&apos;s puzzle
        </h2>
        <p className="text-base text-muted">
          {status}
          {streak > 0 ? ` · ${streak}-day puzzle streak` : ""}
        </p>
      </div>
      <Link
        href="/daily"
        aria-label={
          done ? "See result of today's puzzle" : "Play today's puzzle"
        }
        className={solidButtonClasses}
      >
        {done ? "See result" : "Play"}
      </Link>
    </section>
  );
}
