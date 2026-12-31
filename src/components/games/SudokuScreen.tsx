"use client";

import { useId, useState } from "react";

import { GameFinish } from "@/components/games/GameFinish";
import {
  BoardPlaceholder,
  GameLayout,
  GameTable,
} from "@/components/games/GameLayout";
import { GameStats } from "@/components/games/GameStats";
import { hintClasses } from "@/components/games/pieces";
import { LevelControl } from "@/components/games/LevelControl";
import { SudokuBoard } from "@/components/games/SudokuBoard";
import { ToggleBox } from "@/components/games/ToggleBox";
import { secondaryButtonClasses } from "@/components/ui";
import { useFirstGame } from "@/hooks/useFirstGame";
import { useGameSession } from "@/hooks/useGameSession";
import {
  EMPTY,
  SUDOKU_LEVEL_INFO,
  cellLabel,
  cellPlace,
  createSudokuGame,
  restartSudoku,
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

/** Narrower on phones, where all three buttons share one row. */
const controlClasses = `${secondaryButtonClasses} whitespace-nowrap max-sm:flex-auto max-sm:bg-surface max-sm:px-3 max-sm:text-sm short:min-h-11`;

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

  /** Shows a puzzle that was just dealt, restarted or found in storage. */
  function begin(next: SudokuGame, moveFocus: boolean) {
    setGame(next);
    // A grid found in storage can be full, with some numbers wrong.
    setSelected(Math.max(0, next.cells.indexOf(EMPTY)));
    setRound((current) => current + 1);
    setFocusBoard(moveFocus);
    setMessage("");
    setEntry("");
  }

  /** Another puzzle. */
  function deal(level: SudokuLevel, moveFocus: boolean) {
    // First, because it also starts the daily puzzle's random numbers again.
    session.reset();
    begin(createSudokuGame(level, session.random), moveFocus);
  }

  /** The same puzzle from the start. */
  function restart() {
    if (game !== null) {
      const next = restartSudoku(game);
      session.reset(next);
      begin(next, false);
    }
  }

  useFirstGame(
    "miniSudoku",
    session.resume,
    (saved) => begin(saved, false),
    (level) => deal(level, false),
  );

  /** Shows a changed grid, and ends the game when it is solved. */
  function play(next: SudokuGame, text: string) {
    session.move(next);
    setGame(next);
    if (isSolved(next)) {
      setMessage("Solved! Every row, column and box is right.");
      session.complete(next.level, (timeMs) => ({
        hints: next.hinted.length,
        timeMs,
      }));
    } else if (isFull(next)) {
      setMessage("Full, but some numbers are not right yet.");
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
            inProgress={session.inProgress}
            onRestart={restart}
            onNew={() => game && deal(game.level, false)}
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
              message={message}
              describedBy={helpId}
              focusOnMount={focusBoard}
            />
          }
          controls={
            <div className="flex flex-wrap gap-2 sm:justify-center sm:gap-3">
              <button
                type="button"
                onClick={() => write(EMPTY)}
                className={controlClasses}
              >
                Clear cell
              </button>
              <button
                type="button"
                data-tone="relax"
                onClick={hint}
                className={`${controlClasses} ${hintClasses}`}
              >
                Hint
              </button>
              <button
                type="button"
                aria-pressed={showConflicts}
                onClick={() => setShowConflicts((shown) => !shown)}
                className={controlClasses}
              >
                <ToggleBox on={showConflicts} />
                Show conflicts
              </button>
            </div>
          }
          help={
            <>
              <p>
                Choose a cell, then tap a number. Every row, column and box
                needs each number once. Bold numbers cannot be changed. Hard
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
