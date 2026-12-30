import Link from "next/link";

import { ArrowLeftIcon, RestartIcon, SparklesIcon } from "@/components/Icons";
import { pageTitleClasses, secondaryButtonClasses } from "@/components/ui";
import { useDailyPuzzle } from "@/hooks/useDailyPuzzle";
import { formatShortDay } from "@/lib/calendar";
import { gameByKey } from "@/lib/games/catalog";
import { levelLabel } from "@/lib/games/play";

interface GameHeaderProps {
  title: string;
  /** Left out while there is no game to restart. */
  onRestart?: () => void;
}

/**
 * Title, restart and the way back, shared by every game. In the daily puzzle
 * the title is the page's own, with the date and the game below it.
 */
export function GameHeader({ title, onRestart }: GameHeaderProps) {
  const daily = useDailyPuzzle();

  return (
    <header className="flex flex-col gap-4">
      <h1 className={pageTitleClasses}>{daily ? "Daily puzzle" : title}</h1>
      {daily ? (
        <p className="text-base font-semibold text-muted">
          {formatShortDay(daily.dayKey)} · {gameByKey(daily.game).name} ·{" "}
          {levelLabel(daily)}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <Link href="/play" className={secondaryButtonClasses}>
          <ArrowLeftIcon className="h-4 w-4" />
          Back to Play
        </Link>
        {onRestart ? (
          <button
            type="button"
            onClick={onRestart}
            className={secondaryButtonClasses}
          >
            <RestartIcon className="h-4 w-4" />
            Restart
          </button>
        ) : null}
        {daily?.onNewDay ? (
          <button
            type="button"
            onClick={daily.onNewDay}
            className={secondaryButtonClasses}
          >
            <SparklesIcon className="h-4 w-4" />
            Go to today&apos;s puzzle
          </button>
        ) : null}
      </div>
    </header>
  );
}
