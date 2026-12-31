import { useCallback, useState } from "react";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { RestartIcon } from "@/components/Icons";
import { secondaryButtonClasses } from "@/components/ui";
import { useDailyPuzzle } from "@/hooks/useDailyPuzzle";
import { formatClock } from "@/lib/games/stopwatch";

interface GameStatsProps {
  elapsedMs: number;
  /** What to count next to the time, e.g. moves. */
  counts: readonly { label: string; value: number }[];
  /** Both buttons ask first, because they end the game. */
  inProgress: boolean;
  /** Starts the same puzzle again. */
  onRestart: () => void;
  /** Starts another puzzle at the same level. */
  onNew: () => void;
}

const statClasses = "flex flex-col lg:flex-row lg:items-baseline lg:gap-2";
const labelClasses = "font-mono text-xs font-bold uppercase lg:text-sm";
const valueClasses =
  "font-mono text-xl leading-6 font-bold text-ink tabular-nums lg:text-2xl";
const buttonClasses = `${secondaryButtonClasses} min-h-11! min-w-11 shrink-0 cursor-pointer px-0! whitespace-nowrap max-lg:text-sm`;

const QUESTIONS = {
  restart: {
    title: "Restart this puzzle?",
    description: "The same puzzle starts again, and so does the clock.",
    confirmLabel: "Yes, start again",
  },
  new: {
    title: "Start a new puzzle?",
    description: "This ends the game you are playing.",
    confirmLabel: "Yes, start a new one",
  },
} as const;

type Question = keyof typeof QUESTIONS;

/**
 * Timer, counters, restart and a new puzzle in one row, shared by every game.
 * The numbers are never announced on their own. A day has only one puzzle, so
 * the daily puzzle can only be restarted.
 */
export function GameStats({
  elapsedMs,
  counts,
  inProgress,
  onRestart,
  onNew,
}: GameStatsProps) {
  const daily = useDailyPuzzle();
  const [asking, setAsking] = useState<Question | null>(null);
  const keepPlaying = useCallback(() => setAsking(null), []);

  function start(question: Question) {
    setAsking(null);
    if (question === "restart") {
      onRestart();
    } else {
      onNew();
    }
  }

  function press(question: Question) {
    if (inProgress) {
      setAsking(question);
    } else {
      start(question);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <dl
        aria-live="off"
        className="flex gap-x-3 text-sm text-muted md:gap-x-4 lg:gap-x-6 lg:text-base"
      >
        <div className={statClasses}>
          <dt className={labelClasses}>Time</dt>
          <dd className={valueClasses}>{formatClock(elapsedMs)}</dd>
        </div>
        {counts.map(({ label, value }) => (
          <div key={label} className={statClasses}>
            <dt className={labelClasses}>{label}</dt>
            <dd className={valueClasses}>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => press("restart")}
          aria-label="Restart"
          title="Restart"
          className={buttonClasses}
        >
          <RestartIcon className="h-5 w-5" />
        </button>
        {daily ? null : (
          <button
            type="button"
            onClick={() => press("new")}
            className={`${buttonClasses} px-3! lg:px-4!`}
          >
            New puzzle
          </button>
        )}
      </div>
      <ConfirmDialog
        open={asking !== null}
        {...QUESTIONS[asking ?? "restart"]}
        cancelLabel="Keep playing"
        onConfirm={() => asking !== null && start(asking)}
        onCancel={keepPlaying}
      />
    </div>
  );
}
