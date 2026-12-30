import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";

import { MoodFace } from "@/components/MoodFace";
import { DailyResult } from "@/components/daily/DailyResult";
import {
  cardClasses,
  focusTargetClasses,
  secondaryButtonClasses,
  solidButtonClasses,
} from "@/components/ui";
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
  /** Left out when nothing has been good enough to keep yet. */
  best: GameResult | undefined;
  isNewBest: boolean;
  /** What the best result is for, e.g. "Easy". */
  level: string;
  tone: Category;
  onPlayAgain: () => void;
  /** Extra buttons, such as changing the size. */
  extraActions?: ReactNode;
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
  best,
  isNewBest,
  level,
  tone,
  onPlayAgain,
  extraActions,
}: GameFinishProps) {
  const finished = isFinished(result);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section
      aria-label={finished ? "Game finished" : "Round over"}
      data-tone={tone}
      className={`${cardClasses} mx-auto w-full max-w-2xl`}
    >
      <MoodFace face="happy" className="face-pop h-16 w-16" />
      <h2
        ref={headingRef}
        tabIndex={-1}
        className={`text-3xl leading-tight font-extrabold tracking-tight text-ink sm:text-4xl ${focusTargetClasses}`}
      >
        {finished ? "Nice!" : "Round over:"} {headline}
      </h2>
      {details ? (
        <p className="text-lg font-semibold text-ink">{details}</p>
      ) : null}
      <p className="text-base leading-relaxed text-ink">
        {!finished
          ? `Solve at least ${MIN_SOLVED_WORDS} words to finish`
          : isNewBest || !best
            ? `That is your best on ${level} so far.`
            : `Your best on ${level}: ${formatResult(best)}.`}
      </p>
      <div className="flex flex-wrap gap-4">
        <button
          type="button"
          onClick={onPlayAgain}
          className={solidButtonClasses}
        >
          Play again
        </button>
        {extraActions}
        <Link href="/play" className={secondaryButtonClasses}>
          Back to Play
        </Link>
      </div>
    </section>
  );
}
