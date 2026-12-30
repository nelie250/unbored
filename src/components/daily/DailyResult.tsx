"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

import { FlameIcon } from "@/components/Icons";
import { MoodFace } from "@/components/MoodFace";
import { ShareResult } from "@/components/daily/ShareResult";
import {
  cardClasses,
  focusTargetClasses,
  secondaryButtonClasses,
} from "@/components/ui";
import { useDailyRecords } from "@/hooks/useDailyRecords";
import { useToday } from "@/hooks/useToday";
import { dailyStreak, formatDailyShare } from "@/lib/daily";
import { gameByKey } from "@/lib/games/catalog";
import { formatResult } from "@/lib/games/records";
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
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Next.js runs effects again when it shows a kept page; focus only once.
  const focusPending = useRef(focusOnMount);

  useEffect(() => {
    if (focusPending.current) {
      focusPending.current = false;
      headingRef.current?.focus();
    }
  }, []);

  return (
    <section
      aria-label="Daily puzzle finished"
      data-tone={gameByKey(puzzle.game).tone}
      className={`${cardClasses} mx-auto w-full max-w-2xl`}
    >
      <MoodFace face="happy" className="face-pop h-16 w-16" />
      <div className="flex flex-col gap-3">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className={`text-3xl leading-tight font-extrabold tracking-tight text-ink sm:text-4xl ${focusTargetClasses}`}
        >
          {puzzle.dayKey === today ? "Done today" : "Done"}
        </h2>
        {play ? (
          <p className="text-lg font-semibold text-ink">
            {formatResult(play.result)}
          </p>
        ) : null}
        {current > 0 ? (
          <p className="flex items-center gap-2 text-lg font-semibold text-ink">
            <FlameIcon className="h-5 w-5" />
            Puzzle streak: {current} {current === 1 ? "day" : "days"}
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
      <div>
        <Link href="/play" className={secondaryButtonClasses}>
          More games
        </Link>
      </div>
    </section>
  );
}
