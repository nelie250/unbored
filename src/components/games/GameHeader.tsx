import Link from "next/link";
import type { ReactNode } from "react";

import { ArrowLeftIcon, SparklesIcon } from "@/components/Icons";
import { secondaryButtonClasses } from "@/components/ui";
import { useDailyPuzzle } from "@/hooks/useDailyPuzzle";
import { formatShortDay } from "@/lib/calendar";
import { gameByKey } from "@/lib/games/catalog";
import { levelLabel } from "@/lib/games/play";

/** A plain link on phones, where space is short, and a button from `sm` up. */
const backClasses =
  "inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg text-base font-semibold text-ink focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none sm:min-h-12 sm:gap-2 sm:rounded-full sm:border sm:border-muted sm:bg-chip sm:px-6 sm:hover:bg-surface/60";

interface GameHeaderProps {
  title: string;
  /** Time, counts and restart, beside the title from `lg` up. */
  children?: ReactNode;
}

/**
 * The way back and the title on one line, shared by every game. In the daily
 * puzzle the title is the page's own, with the date and game below.
 */
export function GameHeader({ title, children }: GameHeaderProps) {
  const daily = useDailyPuzzle();

  return (
    <header className="flex flex-col gap-2 sm:gap-4 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-3 sm:gap-4">
          <Link href="/play" aria-label="Back to Play" className={backClasses}>
            <ArrowLeftIcon className="h-5 w-5 sm:h-4 sm:w-4" />
            <span>
              <span className="hidden sm:inline">Back to </span>Play
            </span>
          </Link>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            {daily ? "Daily puzzle" : title}
          </h1>
        </div>
        {daily ? (
          <p className="text-base font-semibold text-muted">
            {formatShortDay(daily.dayKey)} · {gameByKey(daily.game).name} ·{" "}
            {levelLabel(daily)}
          </p>
        ) : null}
      </div>
      {children}
      {daily?.onNewDay ? (
        <div className="w-full">
          <button
            type="button"
            onClick={daily.onNewDay}
            className={secondaryButtonClasses}
          >
            <SparklesIcon className="h-4 w-4" />
            Go to today&apos;s puzzle
          </button>
        </div>
      ) : null}
    </header>
  );
}
