import { useState, type ReactNode } from "react";

import { ChevronDownIcon } from "@/components/Icons";
import { GameHeader } from "@/components/games/GameHeader";
import { trayClasses } from "@/components/games/pieces";
import { gameContainerClasses, mainProps } from "@/components/ui";
import { useDailyPuzzle } from "@/hooks/useDailyPuzzle";
import { GAMES, gameByKey } from "@/lib/games/catalog";
import { formatResult } from "@/lib/games/records";
import type { GameResult } from "@/types/games";

/**
 * The room above the board, which `.game-board` in globals.css takes off the
 * height of the screen. The daily puzzle has one more line in its header, but
 * no levels. From `lg` up the navigation is beside the page, not above it.
 */
const boardTopClasses = {
  game: "[--board-top:12.5rem] short:[--board-top:10.125rem] sm:[--board-top:13.25rem] lg:[--board-top:9.1875rem]",
  daily:
    "[--board-top:9.75rem] short:[--board-top:8.5rem] sm:[--board-top:10.75rem] lg:[--board-top:6.6875rem]",
};

interface GameLayoutProps {
  title: string;
  /** Progress for screen readers only. */
  status: string;
  /** Time, counts and restart; only while a game is being played. */
  stats: ReactNode;
  /** The `LevelControl`. */
  levels: ReactNode;
  children: ReactNode;
}

/** The page of every game: a compact header and the levels above the game. */
export function GameLayout({
  title,
  status,
  stats,
  levels,
  children,
}: GameLayoutProps) {
  const daily = useDailyPuzzle();
  return (
    <main
      {...mainProps}
      // For the hard shadow of the board on phones.
      data-tone={
        daily
          ? gameByKey(daily.game).tone
          : GAMES.find(({ name }) => name === title)?.tone
      }
      className={`${gameContainerClasses} ${daily ? boardTopClasses.daily : boardTopClasses.game}`}
    >
      <GameHeader title={title}>{stats}</GameHeader>
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
      {levels}
      {children}
    </main>
  );
}

interface GameTableProps {
  board: ReactNode;
  /** Buttons, for the games that have them. */
  controls?: ReactNode;
  /** How to play. */
  help: ReactNode;
  /** For the board's `aria-describedby`. */
  helpId?: string;
  /** What the best result is for, e.g. "Easy". */
  level: string;
  best: GameResult | undefined;
}

/**
 * A game being played: the board, then what belongs to it, in one centred
 * column.
 */
export function GameTable({
  board,
  controls,
  help,
  helpId,
  level,
  best,
}: GameTableProps) {
  const daily = useDailyPuzzle();
  const [helpOpen, setHelpOpen] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-160 flex-col gap-(--game-gap)">
      {board}
      {controls}
      {/* The daily puzzle has no best result: everyone plays it once. */}
      {daily ? null : (
        <p className="text-sm text-muted sm:text-center">
          {best ? (
            <>
              Best on {level}:{" "}
              <span className="font-semibold text-ink">
                {formatResult(best)}
              </span>
            </>
          ) : (
            `No best on ${level} yet`
          )}
        </p>
      )}
      <section
        aria-label="About this game"
        className="rounded-[20px] border-[2.5px] border-outline bg-surface px-4 py-1.5 shadow-card"
      >
        <h2 className="text-base font-extrabold text-ink">
          <button
            type="button"
            aria-expanded={helpOpen}
            onClick={() => setHelpOpen((open) => !open)}
            className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 rounded-lg text-left focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none"
          >
            How to play
            <ChevronDownIcon
              className={`h-5 w-5 shrink-0 transition-transform duration-150 motion-reduce:transition-none ${helpOpen ? "rotate-180" : ""}`}
            />
          </button>
        </h2>
        <div
          id={helpId}
          className={`flex flex-col gap-2 pb-2 text-base leading-relaxed text-muted ${helpOpen ? "" : "hidden"}`}
        >
          {help}
        </div>
      </section>
    </div>
  );
}

/** Holds the board's place for the moment before the first game is there. */
export function BoardPlaceholder() {
  return (
    <div
      aria-hidden="true"
      className={`game-board aspect-square rounded-3xl ${trayClasses}`}
    />
  );
}
