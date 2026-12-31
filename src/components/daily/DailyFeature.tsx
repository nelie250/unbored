"use client";

import Link from "next/link";
import { useId } from "react";

import { CheckIcon } from "@/components/Icons";
import { GamePreview } from "@/components/games/GamePreview";
import { secondaryButtonClasses, solidButtonClasses } from "@/components/ui";
import { useDailyRecords } from "@/hooks/useDailyRecords";
import { useToday } from "@/hooks/useToday";
import { formatShortDay } from "@/lib/calendar";
import { dailyPuzzleFor, dailyStreak, isDayDone } from "@/lib/daily";
import { gameByKey } from "@/lib/games/catalog";
import { levelLabel } from "@/lib/games/play";
import { formatClock } from "@/lib/games/stopwatch";
import { together } from "@/lib/text";

/** Makes a link cover the card it is in, so that all of it can be pressed. */
const coverClasses = "after:absolute after:inset-0 after:rounded-3xl";

const cardClasses =
  "tone-card group relative flex flex-col justify-center gap-4 rounded-3xl border-2 border-transparent bg-tone p-4 shadow-card transition-transform duration-150 hover:-translate-y-1 hover:border-ink motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:grid sm:items-center sm:gap-x-8 sm:p-6";

/** The hub gives it a whole row; Home's column has room for a small picture. */
const layoutClasses = {
  hub: "sm:col-span-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:col-span-3 lg:grid-cols-[auto_minmax(0,1fr)_14rem] lg:gap-x-6 lg:gap-y-3",
  home: "sm:grid-cols-[10rem_minmax(0,1fr)] lg:grid-cols-[5rem_minmax(0,1fr)] lg:gap-4 xl:grid-cols-[6rem_minmax(0,1fr)] lg:p-5",
};

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-1 flex-col justify-center rounded-2xl bg-chip px-4 py-3">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-xl font-bold tracking-tight text-ink">{value}</dd>
    </div>
  );
}

interface DailyFeatureProps {
  layout: keyof typeof layoutClasses;
}

/** Today's puzzle as a card with a picture, on the play hub and on Home. */
export function DailyFeature({ layout }: DailyFeatureProps) {
  // Next.js can keep both pages in the document, so the id cannot be fixed.
  const titleId = useId();
  const onHub = layout === "hub";
  // Null until the device has told us its date. The space is kept free.
  const today = useToday();
  const { records } = useDailyRecords();
  const puzzle = today === null ? null : dailyPuzzleFor(today);
  const done = today !== null && isDayDone(records, today);
  const play = today === null ? null : records.completed[today];
  const streak = today === null ? 0 : dailyStreak(records, today).current;

  return (
    <section
      aria-labelledby={titleId}
      data-tone="move"
      className={`${cardClasses} ${layoutClasses[layout]}`}
    >
      <div className="flex items-center gap-4 sm:contents">
        <div
          className={`aspect-square w-24 shrink-0 sm:row-span-2 sm:w-full sm:max-w-80 sm:justify-self-center ${onHub ? "lg:w-44" : "lg:row-span-1"}`}
        >
          {puzzle ? (
            <GamePreview game={puzzle.game} className="h-full w-full" />
          ) : null}
        </div>
        <div
          className={`flex min-w-0 flex-col gap-1 sm:gap-2 sm:self-end lg:gap-0.5 ${onHub ? "" : "lg:self-center"}`}
        >
          <h2
            id={titleId}
            className="text-base font-semibold text-ink sm:text-lg lg:text-base"
          >
            Today&apos;s puzzle
          </h2>
          <p
            className={`text-lg leading-tight font-extrabold tracking-tight text-ink sm:text-3xl ${onHub ? "" : "lg:text-xl"}`}
          >
            {puzzle ? gameByKey(puzzle.game).name : "A new one every day"}
          </p>
          <p className="min-h-6 text-base text-muted">
            {puzzle
              ? `${levelLabel(puzzle)} · ${formatShortDay(puzzle.dayKey)}`
              : null}
            {puzzle && onHub ? (
              <span className="hidden lg:inline">
                {" "}
                · {gameByKey(puzzle.game).description}
              </span>
            ) : null}
          </p>
          {streak > 0 ? (
            // The hub has a place of its own for it from `lg` up.
            <p
              className={`flex items-center gap-1 text-base font-semibold text-ink ${onHub ? "lg:hidden" : ""}`}
            >
              <span>
                <span className="whitespace-nowrap">{streak}-day</span> puzzle
                streak
              </span>
            </p>
          ) : null}
        </div>
      </div>
      <div
        className={`flex flex-wrap items-center gap-3 sm:self-start ${onHub ? "lg:col-start-2" : "lg:col-span-2"}`}
      >
        {done ? (
          <>
            <p className="flex min-h-12 items-center gap-2 text-lg font-bold text-ink">
              <CheckIcon
                strokeWidth={3}
                className="h-6 w-6 rounded-full bg-primary p-1 text-on-accent"
              />
              Done today
            </p>
            <Link
              href="/daily"
              aria-label="See result of today's puzzle"
              className={`${secondaryButtonClasses} static! translate-0! ${coverClasses}`}
            >
              See result
            </Link>
          </>
        ) : (
          <Link
            href="/daily"
            className={`${solidButtonClasses} w-full translate-0! sm:min-h-14 sm:w-auto sm:px-8 sm:text-lg lg:min-h-11 lg:text-base ${onHub ? "" : "lg:w-full"} ${coverClasses}`}
          >
            Play today&apos;s puzzle
          </Link>
        )}
      </div>
      {onHub ? (
        <dl className="hidden flex-col gap-3 lg:col-start-3 lg:row-span-2 lg:row-start-1 lg:flex">
          <Stat
            label="Your streak"
            value={
              streak === 0
                ? "None yet"
                : together(streak, streak === 1 ? "day" : "days")
            }
          />
          <Stat
            label="Your time today"
            value={
              play
                ? formatClock(play.result.timeMs)
                : done
                  ? "Done"
                  : "Not played"
            }
          />
        </dl>
      ) : null}
    </section>
  );
}
