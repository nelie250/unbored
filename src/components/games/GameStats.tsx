import { formatClock } from "@/lib/games/stopwatch";

interface GameStatsProps {
  elapsedMs: number;
  moves: number;
}

const valueClasses = "font-mono text-2xl font-bold text-ink tabular-nums";

/** Timer and move counter, shared by every game. Never announced on its own. */
export function GameStats({ elapsedMs, moves }: GameStatsProps) {
  return (
    <dl aria-live="off" className="flex gap-8 text-base text-muted">
      <div className="flex items-baseline gap-2">
        <dt>Time</dt>
        <dd className={valueClasses}>{formatClock(elapsedMs)}</dd>
      </div>
      <div className="flex items-baseline gap-2">
        <dt>Moves</dt>
        <dd className={valueClasses}>{moves}</dd>
      </div>
    </dl>
  );
}
