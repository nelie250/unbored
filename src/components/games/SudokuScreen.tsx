"use client";

import { useId, useState } from "react";

import { CheckIcon } from "@/components/Icons";
import { GameFinish } from "@/components/games/GameFinish";
import {
  BoardPlaceholder,
  GameLayout,
  GameTable,
} from "@/components/games/GameLayout";
import { GameStats } from "@/components/games/GameStats";
import { LevelControl } from "@/components/games/LevelControl";
import { SudokuBoard } from "@/components/games/SudokuBoard";
import { secondaryButtonClasses } from "@/components/ui";
import { useFirstGame } from "@/hooks/useFirstGame";
import { useGameSession } from "@/hooks/useGameSession";
import {
  EMPTY,
  SUDOKU_LEVEL_INFO,
  cellLabel,
  cellPlace,
  createSudokuGame,
  findConflicts,
  giveHint,
  hintCell,
  isFull,
  isSolved,
  lockReason,
  setNumber,
  type SudokuGame,
} from "@/lib/games/sudoku";
import type { SudokuLevel } from "@/types/games";

const NO_CONFLICTS: ReadonlySet<number> = new Set();

export function SudokuScreen() {
  // Made once the page is ready, never while rendering, so that the server and
  // the browser agree.
  const [game, setGame] = useState<SudokuGame | null>(null);
  const [round, setRound] = useState(0);
  const [focusBoard, setFocusBoard] = useState(false);
  const [selected, setSelected] = useState(0);
  const [showConflicts, setShowConflicts] = useState(false);
  /** Shown on the page and announced. */
  const [message, setMessage] = useState("");
  /** What was written, for screen readers only. */
  const [entry, setEntry] = useState("");
  const session = useGameSession("miniSudoku");
  const helpId = useId();

  const conflictsIn = (next: SudokuGame) =>
    showConflicts
      ? findConflicts(next.cells, SUDOKU_LEVEL_INFO[next.level].layout)
      : NO_CONFLICTS;

  function deal(level: SudokuLevel, moveFocus: boolean) {
    session.reset();
    const next = createSudokuGame(level, session.random);
    setGame(next);
    setSelected(next.cells.indexOf(EMPTY));
    setRound((current) => current + 1);
    setFocusBoard(moveFocus);
    setMessage("");
    setEntry("");
  }

  useFirstGame("miniSudoku", (level) => deal(level, false));

  /** Shows a changed grid, and ends the game when it is solved. */
  function play(next: SudokuGame, text: string) {
    session.startClock();
    setGame(next);
    if (isSolved(next)) {
      setMessage("Solved! Every row, column and box is right.");
      session.complete(next.level, (timeMs) => ({
        hints: next.hinted.length,
        timeMs,
      }));
    } else if (isFull(next)) {
      setMessage("The grid is full, but some numbers are not right yet.");
    } else {
      setMessage(text);
    }
  }

  function write(number: number) {
    if (game === null || isSolved(game)) {
      return;
    }
    const lock = lockReason(game, selected);
    if (lock !== null) {
      setMessage(
        lock === "given"
          ? "That is a starting number, so it stays."
          : "That number came from a hint, so it stays.",
      );
      return;
    }
    const next = setNumber(game, selected, number);
    if (next !== game) {
      play(next, "");
      setEntry(cellLabel(next, selected, conflictsIn(next).has(selected)));
    }
  }

  function hint() {
    const index = game === null ? null : hintCell(game, selected);
    if (game === null || index === null) {
      return;
    }
    setSelected(index);
    setEntry("");
    play(
      giveHint(game, selected),
      `Hint: ${cellPlace(game, index).toLowerCase()} is ${game.solution[index]}.`,
    );
  }

  return (
    <GameLayout
      title="Mini Sudoku"
      status={entry}
      stats={
        session.finish ? null : (
          <GameStats
            onRestart={() => game && deal(game.level, false)}
            elapsedMs={session.elapsedMs}
            counts={[
              {
                label: "Empty",
                value:
                  game?.cells.filter((number) => number === EMPTY).length ?? 0,
              },
              { label: "Hints", value: game?.hinted.length ?? 0 },
            ]}
          />
        )
      }
      levels={
        <LevelControl
          game="miniSudoku"
          current={game?.level}
          inProgress={session.inProgress}
          onChoose={(level) => deal(level, false)}
        />
      }
    >
      {game === null ? (
        <BoardPlaceholder />
      ) : session.finish ? (
        <GameFinish
          result={session.finish.result}
          best={session.bests[game.level]}
          isNewBest={session.finish.isNewBest}
          level={SUDOKU_LEVEL_INFO[game.level].label}
          tone="create"
          onPlayAgain={() => deal(game.level, true)}
        />
      ) : (
        <GameTable
          board={
            <SudokuBoard
              key={round}
              game={game}
              selected={selected}
              onSelect={setSelected}
              onNumber={write}
              conflicts={conflictsIn(game)}
              describedBy={helpId}
              focusOnMount={focusBoard}
            />
          }
          controls={
            <>
              <p
                aria-live="polite"
                className="min-h-7 text-lg font-semibold text-ink sm:text-center"
              >
                {message}
              </p>
              <div className="flex flex-wrap gap-3 sm:justify-center">
                <button
                  type="button"
                  onClick={() => write(EMPTY)}
                  className={secondaryButtonClasses}
                >
                  Clear cell
                </button>
                <button
                  type="button"
                  onClick={hint}
                  className={secondaryButtonClasses}
                >
                  Hint
                </button>
                <button
                  type="button"
                  aria-pressed={showConflicts}
                  onClick={() => setShowConflicts((shown) => !shown)}
                  className={secondaryButtonClasses}
                >
                  <span
                    aria-hidden="true"
                    className="flex h-5 w-5 items-center justify-center rounded-md border-2 border-current"
                  >
                    {showConflicts ? <CheckIcon className="h-4 w-4" /> : null}
                  </span>
                  Show conflicts
                </button>
              </div>
            </>
          }
          help={
            <>
              <p>
                Choose a cell, then tap a number. Every row, column and box
                needs each number once. Bold numbers cannot be changed. Harder
                grids start with fewer numbers.
              </p>
              <p>
                With a keyboard, move with the arrow keys, type a number, and
                press Backspace to clear it.
              </p>
            </>
          }
          helpId={helpId}
          level={SUDOKU_LEVEL_INFO[game.level].label}
          best={session.bests[game.level]}
        />
      )}
    </GameLayout>
  );
}
