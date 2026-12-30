import { formatClock } from "@/lib/games/stopwatch";

interface GameStatsProps {
  elapsedMs: number;
  /** What to count next to the time, e.g. moves. */
  counts: readonly { label: string; value: number }[];
}

const valueClasses = "font-mono text-2xl font-bold text-ink tabular-nums";

/** Timer and counters, shared by every game. Never announced on its own. */
export function GameStats({ elapsedMs, counts }: GameStatsProps) {
  return (
    <dl
      aria-live="off"
      className="flex flex-wrap gap-x-6 gap-y-2 text-base text-muted sm:gap-x-8"
    >
      <div className="flex items-baseline gap-2">
        <dt>Time</dt>
        <dd className={valueClasses}>{formatClock(elapsedMs)}</dd>
      </div>
      {counts.map(({ label, value }) => (
        <div key={label} className="flex items-baseline gap-2">
          <dt>{label}</dt>
          <dd className={valueClasses}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
