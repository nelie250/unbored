"use client";

import Link from "next/link";

import { solidButtonClasses } from "@/components/ui";
import { useDailyRecords } from "@/hooks/useDailyRecords";
import { useToday } from "@/hooks/useToday";
import { dailyPuzzleFor, dailyStreak, isDayDone } from "@/lib/daily";
import { gameByKey } from "@/lib/games/catalog";

/** The way to today's puzzle, on Home and Play. */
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
      data-tone="learn"
      className="tone-card flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-tone p-6 shadow-card"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <h2
          id="daily-card"
          className="text-2xl font-bold tracking-tight text-ink"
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
