"use client";

import Link from "next/link";

import { FlameIcon } from "@/components/Icons";
import { ShareResult } from "@/components/daily/ShareResult";
import { FinishCard } from "@/components/games/FinishCard";
import { PixelPictureArt } from "@/components/games/PixelPictureArt";
import { secondaryButtonClasses } from "@/components/ui";
import { useDailyRecords } from "@/hooks/useDailyRecords";
import { useToday } from "@/hooks/useToday";
import { dailyStreak, formatDailyShare } from "@/lib/daily";
import { gameByKey } from "@/lib/games/catalog";
import { pictureForDay } from "@/lib/games/pixel-picture";
import { formatResult, levelOf } from "@/lib/games/records";
import { together } from "@/lib/text";
import type { DailyPuzzle } from "@/types/daily";
import type { GamePlay } from "@/types/games";

interface DailyResultProps {
  puzzle: DailyPuzzle;
  /** Null when the saved result could not be read. */
  play: GamePlay | null;
  /** Takes focus, for when the game that was here has just ended. */
  focusOnMount?: boolean;
}

/** A finished daily puzzle: how it went, the streak, and sharing. */
export function DailyResult({
  puzzle,
  play,
  focusOnMount = false,
}: DailyResultProps) {
  const { records } = useDailyRecords();
  const today = useToday() ?? puzzle.dayKey;
  const { current } = dailyStreak(records, today);

  return (
    <FinishCard
      label="Daily puzzle finished"
      tone={gameByKey(puzzle.game).tone}
      heading={puzzle.dayKey === today ? "Done today" : "Done"}
      focusOnMount={focusOnMount}
      actions={
        <Link href="/play" className={secondaryButtonClasses}>
          More games
        </Link>
      }
    >
      {puzzle.game === "pixelPicture" ? <DayPicture puzzle={puzzle} /> : null}
      <div className="flex flex-col gap-2">
        {play ? (
          <p className="text-lg font-semibold text-ink">
            {formatResult(play.result)}
          </p>
        ) : null}
        {current > 0 ? (
          <p className="flex items-center gap-2 text-lg font-semibold text-ink">
            <FlameIcon className="h-5 w-5" />
            Puzzle streak: {together(current, current === 1 ? "day" : "days")}
          </p>
        ) : null}
      </div>
      {play ? (
        <ShareResult text={formatDailyShare(puzzle.dayKey, play)} />
      ) : null}
      <p className="text-base leading-relaxed text-ink">
        {puzzle.dayKey === today
          ? "The next puzzle arrives at midnight. The other games are always open."
          : "A new puzzle is ready."}
      </p>
    </FinishCard>
  );
}

/** The picture that a finished Pixel Picture day was hiding. */
function DayPicture({ puzzle }: { puzzle: DailyPuzzle }) {
  const level = levelOf("pixelPicture", puzzle.level);
  return (
    <PixelPictureArt
      level={level}
      picture={pictureForDay(level, puzzle.dayKey)}
    />
  );
}
