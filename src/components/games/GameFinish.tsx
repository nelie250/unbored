import Link from "next/link";
import { together } from "@/lib/text";
import type { ReactNode } from "react";

import { DailyResult } from "@/components/daily/DailyResult";
import { FinishCard } from "@/components/games/FinishCard";
import { secondaryButtonClasses, solidButtonClasses } from "@/components/ui";
import { useDailyPuzzle } from "@/hooks/useDailyPuzzle";
import { formatResult, isFinished } from "@/lib/games/records";
import { MIN_SOLVED_WORDS } from "@/lib/games/word-scramble";
import type { Category } from "@/types/activity";
import type { GameResult } from "@/types/games";

interface GameFinishProps {
  result: GameResult;
  /** Says the result in the game's own words, instead of the usual ones. */
  headline?: string;
  /** A line under the headline, for what it leaves out. */
  details?: string;
  /** What the game was hiding. */
  picture?: ReactNode;
  /** Left out when nothing has been good enough to keep yet. */
  best: GameResult | undefined;
  isNewBest: boolean;
  /** What the best result is for, e.g. "Easy". */
  level: string;
  tone: Category;
  onPlayAgain: () => void;
}

/**
 * The end of a game, shared by every game. Takes focus when it appears. The
 * daily puzzle ends with its streak and sharing instead of another round, unless
 * it does not count as finished yet.
 */
export function GameFinish(props: GameFinishProps) {
  const daily = useDailyPuzzle();
  return daily && isFinished(props.result) ? (
    <DailyResult
      puzzle={daily}
      play={{ game: daily.game, level: daily.level, result: props.result }}
      focusOnMount
    />
  ) : (
    <RoundFinish {...props} />
  );
}

function RoundFinish({
  result,
  headline = formatResult(result),
  details,
  picture,
  best,
  isNewBest,
  level,
  tone,
  onPlayAgain,
}: GameFinishProps) {
  const finished = isFinished(result);

  return (
    <FinishCard
      label={finished ? "Game finished" : "Round over"}
      tone={tone}
      heading={
        <>
          {finished ? "Nice!" : "Round over:"} {headline}
        </>
      }
      focusOnMount
      actions={
        <>
          <button
            type="button"
            onClick={onPlayAgain}
            className={solidButtonClasses}
          >
            Play again
          </button>
          <Link href="/play" className={secondaryButtonClasses}>
            Back to Play
          </Link>
        </>
      }
    >
      {picture}
      <div className="flex flex-col gap-2">
        {details ? (
          <p className="text-lg font-semibold text-ink">{details}</p>
        ) : null}
        <p className="text-base leading-relaxed text-ink">
          {!finished
            ? `Solve at least ${together(MIN_SOLVED_WORDS, "words")} to finish`
            : isNewBest || !best
              ? `That is your best on ${level} so far.`
              : `Your best on ${level}: ${formatResult(best)}.`}
        </p>
      </div>
    </FinishCard>
  );
}
