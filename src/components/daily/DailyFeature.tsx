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

const ticketClasses =
  "tone-card group relative rounded-[20px] border-[2.5px] border-outline bg-tone shadow-lift transition-transform duration-150 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0";

const holeClasses =
  "absolute h-5.5 w-5.5 rounded-full border-[2.5px] border-outline bg-paper";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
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
  /** On phones it takes the place of "Admit one", to save a line. */
  level?: string;
}

/** "Admit one · Today's puzzle · 31 Dec" */
function TicketLabel({ titleId, day, level }: TicketLabelProps) {
  return (
    <div className="flex flex-wrap gap-x-1.5 font-mono text-xs font-bold text-muted uppercase">
      <p className={level === undefined ? "" : "max-sm:hidden"}>Admit one ·</p>
      <h2 id={titleId} className="font-mono">
        Today&apos;s puzzle
      </h2>
      {day ? <p className="whitespace-nowrap">· {day}</p> : null}
      {level ? <p className="sm:hidden">· {level}</p> : null}
    </div>
  );
}

function PuzzleStreak({ days }: { days: number }) {
  return days > 0 ? (
    <span>
      <span className="whitespace-nowrap">{days}-day</span> puzzle streak
    </span>
  ) : null;
}

interface DailyActionProps {
  done: boolean;
  /** For phones on the hub: the streak goes beside the button, to save a line. */
  streak?: number;
}

/** The button, or the result once it is done. It covers the whole card. */
function DailyAction({ done, streak }: DailyActionProps) {
  const isHub = streak !== undefined;
  const note = isHub ? (
    <p className="text-sm font-semibold text-ink empty:hidden sm:hidden">
      <PuzzleStreak days={streak} />
    </p>
  ) : null;

  return done ? (
    <div
      className={`flex flex-wrap items-center gap-3 ${isHub ? "max-sm:justify-between" : ""}`}
    >
      <div>
        <p
          className={`flex items-center gap-2 text-lg font-bold text-ink ${isHub ? "sm:min-h-12" : "min-h-12"}`}
        >
          <CheckIcon
            strokeWidth={3}
            className="h-6 w-6 rounded-full bg-primary p-1 text-on-accent"
          />
          Done today
        </p>
        {note}
      </div>
      <Link
        href="/daily"
        aria-label="See result of today's puzzle"
        className={`${secondaryButtonClasses} static! translate-0! ${coverClasses}`}
      >
        See result
      </Link>
    </div>
  ) : (
    <div className="flex items-center gap-3">
      {note}
      <Link
        href="/daily"
        className={`${solidButtonClasses} flex-1 translate-0! ${coverClasses} ${isHub ? "whitespace-nowrap max-sm:px-4 sm:flex-none" : ""}`}
      >
        Play today&apos;s puzzle
      </Link>
    </div>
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

  if (layout === "home") {
    return (
      <section
        aria-labelledby={titleId}
        data-tone="move"
        className={`${ticketClasses} flex flex-col p-5`}
      >
        <TicketLabel titleId={titleId} day={day} />
        <div className="flex items-center justify-between gap-3 pt-2">
          <p className="min-h-14 font-display text-3xl leading-7 font-extrabold tracking-tight text-ink">
            {puzzle ? gameByKey(puzzle.game).name : "A new one every day"}
          </p>
          <div className="h-16 w-16 shrink-0">
            {puzzle ? (
              <GamePreview game={puzzle.game} className="h-full w-full" />
            ) : null}
          </div>
        </div>
        {/* The line to tear along, with half a hole punched at each end. */}
        <div
          aria-hidden="true"
          className="relative -mx-5 my-4 border-t-[2.5px] border-dashed border-outline"
        >
          <span className={`${holeClasses} -top-3 -left-3`} />
          <span className={`${holeClasses} -top-3 -right-3`} />
        </div>
        <div className="flex flex-col gap-3">
          <p className="flex min-h-6 flex-wrap justify-between gap-x-3 text-base font-semibold text-ink">
            <span>{puzzle ? levelLabel(puzzle) : null}</span>
            <PuzzleStreak days={streak} />
          </p>
          <DailyAction done={done} />
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby={titleId}
      data-tone="move"
      className={`${ticketClasses} grid sm:col-span-2 sm:grid-cols-[minmax(0,1fr)_auto_12rem] sm:grid-rows-[1fr_auto] lg:col-span-3 lg:grid-cols-[minmax(0,1fr)_auto_15rem]`}
    >
      <div className="flex flex-col gap-1.5 px-4 pt-3 pb-3.5 sm:gap-2 sm:px-6 sm:pt-5 sm:pb-4">
        <TicketLabel
          titleId={titleId}
          day={day}
          level={puzzle ? levelLabel(puzzle) : ""}
        />
        <div className="flex items-center justify-between gap-3 sm:gap-6">
          <div className="flex min-w-0 flex-col gap-2">
            <p className="min-h-14 font-display text-3xl leading-7 font-extrabold tracking-tight text-ink sm:min-h-0 sm:text-4xl sm:leading-none lg:text-feature lg:leading-none">
              {puzzle ? gameByKey(puzzle.game).name : "A new one every day"}
            </p>
            <p className="hidden min-h-6 text-base text-muted sm:block">
              {puzzle ? gameByKey(puzzle.game).description : null}
            </p>
          </div>
          <div className="h-14 w-14 shrink-0 sm:h-28 sm:w-28">
            {puzzle ? (
              <GamePreview game={puzzle.game} className="h-full w-full" />
            ) : null}
          </div>
        </div>
      </div>
      {/* The line to tear along: across on phones, and down from `sm` up. */}
      <div
        aria-hidden="true"
        className="relative border-t-[2.5px] border-dashed border-outline sm:row-span-2 sm:border-t-0 sm:border-l-[2.5px]"
      >
        <span className={`${holeClasses} -top-3 -left-3`} />
        <span
          className={`${holeClasses} -top-3 -right-3 sm:top-auto sm:right-auto sm:-bottom-3 sm:-left-3`}
        />
      </div>
      <div className="hidden sm:row-span-2 sm:flex sm:flex-col sm:justify-center sm:p-6">
        <dl className="flex flex-col gap-3">
          <Stat label="Level" value={puzzle ? levelLabel(puzzle) : "–"} />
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
      </div>
      <div className="px-4 pt-3 pb-4 sm:col-start-1 sm:row-start-2 sm:px-6 sm:pt-0 sm:pb-6">
        <DailyAction done={done} streak={streak} />
      </div>
    </section>
  );
}
