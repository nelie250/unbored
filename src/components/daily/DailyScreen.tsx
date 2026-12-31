"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from "react";

import { DailyResult } from "@/components/daily/DailyResult";
import { GameHeader } from "@/components/games/GameHeader";
import { LightsScreen } from "@/components/games/LightsScreen";
import { MemoryMatchScreen } from "@/components/games/MemoryMatchScreen";
import { PixelPictureScreen } from "@/components/games/PixelPictureScreen";
import { SudokuScreen } from "@/components/games/SudokuScreen";
import { TileSlideScreen } from "@/components/games/TileSlideScreen";
import { WordScrambleScreen } from "@/components/games/WordScrambleScreen";
import { gameContainerClasses, mainProps } from "@/components/ui";
import { DailySessionContext, type DailySession } from "@/hooks/useDailyPuzzle";
import { useDailyRecords } from "@/hooks/useDailyRecords";
import { useToday } from "@/hooks/useToday";
import { dailyPuzzleFor, isDayDone } from "@/lib/daily";
import type { GameKey } from "@/types/games";

const SCREENS: Record<GameKey, ComponentType> = {
  memory: MemoryMatchScreen,
  tileSlide: TileSlideScreen,
  wordScramble: WordScrambleScreen,
  miniSudoku: SudokuScreen,
  goodnightWindows: LightsScreen,
  pixelPicture: PixelPictureScreen,
};

/** Today's puzzle, played on the normal game screens, or how it went. */
export function DailyScreen() {
  const today = useToday();
  const { records } = useDailyRecords();
  // A puzzle that was started stays on the page when the date changes.
  const [startedDay, setStartedDay] = useState<string | null>(null);
  const day = startedDay ?? today;
  const newDay = startedDay !== null && today !== null && today !== startedDay;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const lastDay = useRef(day);

  const session = useMemo<DailySession | null>(
    () =>
      day === null
        ? null
        : {
            ...dailyPuzzleFor(day),
            onStart: () => setStartedDay(day),
            onNewDay: newDay ? () => setStartedDay(null) : undefined,
          },
    [day, newDay],
  );

  // A new day replaces the page, along with the button that had focus.
  useEffect(() => {
    const changed = lastDay.current !== null && lastDay.current !== day;
    lastDay.current = day;
    if (changed && document.activeElement === document.body) {
      wrapperRef.current?.querySelector("main")?.focus();
    }
  }, [day]);

  if (session === null) {
    return (
      <main {...mainProps} className={gameContainerClasses}>
        <GameHeader title="Daily puzzle" />
        <p className="text-base leading-relaxed text-muted">
          A new puzzle every day, the same for everyone.
        </p>
      </main>
    );
  }

  const Screen = SCREENS[session.game];
  return (
    <DailySessionContext value={session}>
      <div ref={wrapperRef} className="contents">
        {startedDay === null && isDayDone(records, session.dayKey) ? (
          <main {...mainProps} className={gameContainerClasses}>
            <GameHeader title="Daily puzzle" />
            <DailyResult
              puzzle={session}
              play={records.completed[session.dayKey]}
            />
          </main>
        ) : (
          <Screen key={session.dayKey} />
        )}
      </div>
    </DailySessionContext>
  );
}
