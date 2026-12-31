"use client";

import Link from "next/link";
import { useId } from "react";

import { CheckIcon } from "@/components/Icons";
import { GamePreview } from "@/components/games/GamePreview";
import { secondaryButtonClasses, solidButtonClasses } from "@/components/ui";
import { useDailyRecords } from "@/hooks/useDailyRecords";
import { useToday } from "@/hooks/useToday";
import { formatShortDay } from "@/lib/calendar";
import { dailyPar, dailyPuzzleFor, dailyStreak, isDayDone } from "@/lib/daily";
import { gameByKey } from "@/lib/games/catalog";
import { levelLabel } from "@/lib/games/play";
import { formatClock } from "@/lib/games/stopwatch";
import { together } from "@/lib/text";

/** Makes a link cover the card it is in, so that all of it can be pressed. */
const coverClasses = "after:absolute after:inset-0 after:rounded-3xl";

const ticketClasses =
  "tone-card group relative rounded-[20px] border-[2.5px] border-outline bg-tone shadow-lift transition-transform duration-150 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0";

const holeClasses =
  "absolute h-5.5 w-5.5 rounded-full border-[2.5px] border-outline bg-paper";

function Stat({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt className="font-mono text-xs font-bold text-muted uppercase">
        {label}
      </dt>
      <dd className="font-display text-xl leading-6 font-extrabold tracking-tight text-ink">
        {value}
      </dd>
    </div>
  );
}

interface TicketLabelProps {
  titleId: string;
  day?: string;
  isHub: boolean;
}

/** "Admit one · Today's puzzle · 31 Dec"; phones have room for a part of it. */
function TicketLabel({ titleId, day, isHub }: TicketLabelProps) {
  return (
    <div
      className={`flex flex-wrap gap-x-1.5 font-mono text-xs font-bold text-muted uppercase ${isHub ? "" : "max-sm:col-start-2 max-sm:row-start-1"}`}
    >
      <p className={isHub ? "" : "max-sm:hidden"}>Admit one</p>
      <span aria-hidden="true" className="max-sm:hidden">
        ·
      </span>
      <h2 id={titleId} className={`font-mono ${isHub ? "max-sm:sr-only" : ""}`}>
        Today&apos;s puzzle
      </h2>
      {day ? (
        <p className={`whitespace-nowrap ${isHub ? "" : "max-sm:sr-only"}`}>
          · {day}
        </p>
      ) : null}
    </div>
  );
}

function PuzzleStreak({ days }: { days: number }) {
  return days > 0 ? (
    <span>
      <span className="whitespace-nowrap">{days}-day</span>{" "}
      <span className="max-sm:sr-only">puzzle </span>streak
    </span>
  ) : null;
}

interface DailyActionProps {
  done: boolean;
  isHub: boolean;
}

/**
 * The button, or the result once it is done. It covers the whole card. On
 * phones it is a pill: under the name on the hub, and at the end of the row on
 * Home, where it has room for one word.
 */
function DailyAction({ done, isHub }: DailyActionProps) {
  const placeClasses = isHub
    ? ""
    : "max-sm:col-start-3 max-sm:row-span-3 max-sm:row-start-1";
  const pillClasses =
    "max-sm:min-h-11 max-sm:rounded-full max-sm:px-3.5 max-sm:text-base max-sm:whitespace-nowrap";

  return done ? (
    <div
      className={`flex flex-wrap items-center gap-x-3 sm:gap-3 ${isHub ? "" : "max-sm:contents"}`}
    >
      <p
        className={`flex items-center gap-2 font-bold text-ink sm:min-h-12 sm:text-lg ${isHub ? "" : "max-sm:col-start-2 max-sm:row-start-3 max-sm:text-sm"}`}
      >
        <CheckIcon
          strokeWidth={3}
          className="h-5 w-5 rounded-full bg-primary p-1 text-on-accent sm:h-6 sm:w-6"
        />
        Done today
      </p>
      <Link
        href="/daily"
        aria-label="See result of today's puzzle"
        className={`${secondaryButtonClasses} static! translate-0! ${coverClasses} ${pillClasses} ${placeClasses}`}
      >
        See result
      </Link>
    </div>
  ) : (
    <Link
      href="/daily"
      className={`${solidButtonClasses} translate-0! ${coverClasses} ${pillClasses} ${placeClasses} ${isHub ? "w-fit" : "sm:w-full"}`}
    >
      <span>
        Play{" "}
        <span className={isHub ? "" : "max-sm:sr-only"}>
          today&apos;s puzzle
        </span>
      </span>
    </Link>
  );
}

interface DailyFeatureProps {
  layout: "hub" | "home";
}

/** Today's puzzle as a card with a picture, on the play hub and on Home. */
export function DailyFeature({ layout }: DailyFeatureProps) {
  // Next.js can keep both pages in the document, so the id cannot be fixed.
  const titleId = useId();
  // Null until the device has told us its date. The space is kept free.
  const today = useToday();
  const { records } = useDailyRecords();
  const puzzle = today === null ? null : dailyPuzzleFor(today);
  const done = today !== null && isDayDone(records, today);
  const play = today === null ? null : records.completed[today];
  const streak = today === null ? 0 : dailyStreak(records, today).current;

  const day = puzzle ? formatShortDay(puzzle.dayKey) : undefined;
  const par = today === null ? null : dailyPar(today);
  const parText = par === null ? null : ` · ${together("par", par)}`;

  if (layout === "home") {
    return (
      <section
        aria-labelledby={titleId}
        data-tone="move"
        className={`${ticketClasses} grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 px-3 py-2.5 sm:flex sm:flex-col sm:items-stretch sm:p-5`}
      >
        <TicketLabel titleId={titleId} day={day} isHub={false} />
        <div className="contents sm:flex sm:items-center sm:justify-between sm:gap-3 sm:pt-2">
          <p className="col-start-2 row-start-2 font-display text-xl leading-5 font-extrabold tracking-tight text-ink sm:min-h-14 sm:text-3xl sm:leading-7">
            {puzzle ? gameByKey(puzzle.game).name : "A new one every day"}
          </p>
          <div className="col-start-1 row-span-3 row-start-1 h-14 w-14 shrink-0 sm:h-16 sm:w-16 tall:h-16 tall:w-16">
            {puzzle ? (
              <GamePreview game={puzzle.game} className="h-full w-full" />
            ) : null}
          </div>
        </div>
        {/* The line to tear along, with half a hole punched at each end. On
            phones there are only the holes. */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-1/2 sm:relative sm:top-auto sm:-mx-5 sm:my-4 sm:border-t-[2.5px] sm:border-dashed sm:border-outline"
        >
          <span className={`${holeClasses} -top-3 -left-3`} />
          <span className={`${holeClasses} -top-3 -right-3`} />
        </div>
        <div className="contents sm:flex sm:flex-col sm:gap-3">
          <p
            className={`col-start-2 flex min-h-5 flex-wrap gap-x-1 text-sm font-medium text-ink sm:min-h-6 sm:justify-between sm:gap-x-3 sm:text-base sm:font-semibold ${done ? "max-sm:hidden" : "row-start-3"}`}
          >
            <span>
              {puzzle ? levelLabel(puzzle) : null}
              {/* No room for it on phones, beside the streak. */}
              <span className="max-sm:hidden">{parText}</span>
            </span>
            {streak > 0 ? (
              <span aria-hidden="true" className="sm:hidden">
                ·
              </span>
            ) : null}
            <PuzzleStreak days={streak} />
          </p>
          <DailyAction done={done} isHub={false} />
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby={titleId}
      data-tone="move"
      className={`${ticketClasses} col-span-full grid grid-cols-[minmax(0,1fr)_auto_5.75rem] grid-rows-[1fr_auto] sm:grid-cols-[minmax(0,1fr)_auto_12rem] lg:grid-cols-[minmax(0,1fr)_auto_15rem]`}
    >
      <div className="flex flex-col gap-1 px-4 pt-2.5 sm:gap-2 sm:px-6 sm:pt-5 sm:pb-4">
        <TicketLabel titleId={titleId} day={day} isHub />
        <div className="flex items-center justify-between gap-6">
          <div className="flex min-w-0 flex-col gap-0.5 sm:gap-2">
            <p className="font-display text-xl leading-6 font-extrabold tracking-tight text-ink sm:text-4xl sm:leading-none lg:text-feature lg:leading-none">
              {puzzle ? gameByKey(puzzle.game).name : "A new one every day"}
            </p>
            <p className="hidden min-h-6 text-base text-muted sm:block">
              {puzzle ? gameByKey(puzzle.game).description : null}
            </p>
            {/* From `sm` up the level is on the stub. */}
            <p
              className={`min-h-5 text-sm text-ink sm:hidden ${done ? "hidden" : ""}`}
            >
              {puzzle ? levelLabel(puzzle) : null}
              {parText}
            </p>
          </div>
          <div className="hidden h-28 w-28 shrink-0 sm:block">
            {puzzle ? (
              <GamePreview game={puzzle.game} className="h-full w-full" />
            ) : null}
          </div>
        </div>
      </div>
      {/* The line to tear along. */}
      <div
        aria-hidden="true"
        className="relative row-span-2 border-l-[2.5px] border-dashed border-outline"
      >
        <span className={`${holeClasses} -top-3 -left-3`} />
        <span className={`${holeClasses} -bottom-3 -left-3`} />
      </div>
      <div className="row-span-2 flex flex-col justify-center px-1.5 sm:p-6">
        <dl className="flex flex-col gap-3 max-sm:text-center">
          <Stat
            label={par === null ? "Level" : `Level · ${together("par", par)}`}
            value={puzzle ? levelLabel(puzzle) : "–"}
            className="max-sm:hidden"
          />
          <Stat
            label="Your streak"
            value={
              streak === 0
                ? "None yet"
                : together(streak, streak === 1 ? "day" : "days")
            }
          />
          <Stat
            className="max-sm:hidden"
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
      </div>
      <div className="col-start-1 row-start-2 px-4 pt-2 pb-2.5 sm:px-6 sm:pt-0 sm:pb-6 tall:pb-3.5">
        <DailyAction done={done} isHub />
      </div>
    </section>
  );
}
