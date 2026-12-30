import { RestartIcon } from "@/components/Icons";
import { formatClock } from "@/lib/games/stopwatch";

interface GameStatsProps {
  elapsedMs: number;
  /** What to count next to the time, e.g. moves. */
  counts: readonly { label: string; value: number }[];
  onRestart: () => void;
}

const statClasses = "flex flex-col lg:flex-row lg:items-baseline lg:gap-2";
const valueClasses =
  "font-mono text-xl leading-6 font-bold text-ink tabular-nums lg:text-2xl";

/**
 * Timer, counters and restart in one row, shared by every game. The numbers are
 * never announced on their own.
 */
export function GameStats({ elapsedMs, counts, onRestart }: GameStatsProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dl
        aria-live="off"
        className="flex gap-x-6 text-sm text-muted sm:gap-x-4 lg:gap-x-8 lg:text-base"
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
        className="inline-flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-muted bg-chip text-base font-semibold text-ink hover:bg-surface/60 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none lg:px-6"
      >
        <RestartIcon className="h-5 w-5 lg:h-4 lg:w-4" />
        <span className="sr-only lg:not-sr-only">Restart</span>
      </button>
    </div>
  );
}
