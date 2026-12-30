import { useState, type ReactNode } from "react";

import { ChevronDownIcon } from "@/components/Icons";
import { GameHeader } from "@/components/games/GameHeader";
import { gameContainerClasses, mainProps } from "@/components/ui";
import { useDailyPuzzle } from "@/hooks/useDailyPuzzle";
import { formatResult } from "@/lib/games/records";
import type { GameResult } from "@/types/games";

/**
 * The room above the board, which `.game-board` in globals.css takes off the
 * height of the screen. The daily puzzle has one more line in its header.
 */
const boardTopClasses = {
  game: "[--board-top:8.5rem] sm:[--board-top:14.5rem] lg:[--board-top:10.5rem]",
  daily:
    "[--board-top:10.5rem] sm:[--board-top:16.5rem] lg:[--board-top:12.5rem]",
};

interface GameLayoutProps {
  title: string;
  /** Progress for screen readers only. */
  status: string;
  /** Time, counts and restart; only while a game is being played. */
  stats: ReactNode;
  children: ReactNode;
}

/** The page of every game: a compact header above the levels, game or finish. */
export function GameLayout({
  title,
  status,
  stats,
  children,
}: GameLayoutProps) {
  const daily = useDailyPuzzle();
  return (
    <main
      {...mainProps}
      className={`${gameContainerClasses} ${daily ? boardTopClasses.daily : boardTopClasses.game}`}
    >
      <GameHeader title={title}>{stats}</GameHeader>
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
      {children}
    </main>
  );
}

interface GameTableProps {
  board: ReactNode;
  /** Messages and buttons. */
  controls: ReactNode;
  /** How to play. */
  help: ReactNode;
  /** For the board's `aria-describedby`. */
  helpId?: string;
  /** What the best result is for, e.g. "Easy". */
  level: string;
  best: GameResult | undefined;
}

/**
 * A game being played. The board comes first; the rest is below it, or beside
 * it from `lg` up.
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
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,40rem)_minmax(0,1fr)] lg:items-start lg:gap-8">
      {board}
      <div className="flex min-w-0 flex-col gap-4">
        {controls}
        <section
          aria-label="About this game"
          className="flex flex-col gap-1 rounded-3xl border border-line bg-chip px-4 py-2 lg:gap-3 lg:p-6"
        >
          <h2 className="text-base font-bold text-ink lg:text-xl">
            <button
              type="button"
              aria-expanded={helpOpen}
              onClick={() => setHelpOpen((open) => !open)}
              className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 rounded-lg text-left focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none lg:hidden"
            >
              How to play
              <ChevronDownIcon
                className={`h-5 w-5 shrink-0 transition-transform duration-150 motion-reduce:transition-none ${helpOpen ? "rotate-180" : ""}`}
              />
            </button>
            <span className="hidden lg:inline">How to play</span>
          </h2>
          <div
            id={helpId}
            className={`flex flex-col gap-2 pb-2 text-base leading-relaxed text-muted lg:pb-0 ${helpOpen ? "" : "max-lg:hidden"}`}
          >
            {help}
          </div>
          {/* The daily puzzle has no best result: everyone plays it once. */}
          {daily ? null : (
            <p className="border-t border-line pt-3 pb-2 text-base text-muted lg:pt-4 lg:pb-0">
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
        </section>
      </div>
    </div>
  );
}
