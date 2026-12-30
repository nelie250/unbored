import { useEffect, useRef } from "react";

import { RestartIcon } from "@/components/Icons";
import { formatClock } from "@/lib/games/stopwatch";

interface GameStatsProps {
  elapsedMs: number;
  /** What to count next to the time, e.g. moves. */
  counts: readonly { label: string; value: number }[];
  onRestart: () => void;
}

const statClasses = "flex flex-col sm:flex-row sm:items-baseline sm:gap-2";
const valueClasses =
  "font-mono text-xl leading-6 font-bold text-ink tabular-nums sm:text-2xl";

/**
 * Timer, counters and restart in one row, shared by every game. The numbers are
 * never announced on their own. It appears with a new game, so it also goes back
 * to the top of the page, in case the levels or the last result were scrolled.
 */
export function GameStats({ elapsedMs, counts, onRestart }: GameStatsProps) {
  // Next.js runs effects again when it shows a kept page; scroll only once.
  const scrollPending = useRef(true);

  useEffect(() => {
    if (scrollPending.current && window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    scrollPending.current = false;
  }, []);

  return (
    <div className="flex items-center justify-between gap-4">
      <dl
        aria-live="off"
        className="flex gap-x-6 text-sm text-muted sm:gap-x-8 sm:text-base"
      >
        <div className={statClasses}>
          <dt>Time</dt>
          <dd className={valueClasses}>{formatClock(elapsedMs)}</dd>
        </div>
        {counts.map(({ label, value }) => (
          <div key={label} className={statClasses}>
            <dt>{label}</dt>
            <dd className={valueClasses}>{value}</dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        onClick={onRestart}
        className="inline-flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-muted bg-chip text-base font-semibold text-ink hover:bg-surface/60 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none sm:h-12 sm:px-6"
      >
        <RestartIcon className="h-5 w-5 sm:h-4 sm:w-4" />
        <span className="sr-only sm:not-sr-only">Restart</span>
      </button>
    </div>
  );
}
