import { useEffect, useRef, type KeyboardEvent } from "react";

import { pieceClasses, trayClasses } from "@/components/games/pieces";
import { nextGridIndex } from "@/lib/games/grid";
import {
  EMPTY,
  SUDOKU_LEVEL_INFO,
  cellLabel,
  lockReason,
  type SudokuGame,
} from "@/lib/games/sudoku";

interface SudokuBoardProps {
  game: SudokuGame;
  selected: number;
  onSelect: (index: number) => void;
  /** Writes in the selected cell; `EMPTY` clears it. */
  onNumber: (number: number) => void;
  /** Cells to mark as repeated. */
  conflicts: ReadonlySet<number>;
  /** Shown on the bottom edge of the grid and announced. */
  message: string;
  /** Id of the help text. */
  describedBy: string;
  /** Focuses the selected cell, for when the button that dealt it has gone. */
  focusOnMount: boolean;
}

/**
 * The grid, with one Tab stop, above the number pad. Keys work in both, so the
 * mouse and the keyboard can be mixed.
 */
export function SudokuBoard({
  game,
  selected,
  onSelect,
  onNumber,
  conflicts,
  message,
  describedBy,
  focusOnMount,
}: SudokuBoardProps) {
  const { size, boxRows, boxColumns } = SUDOKU_LEVEL_INFO[game.level].layout;
  const lines = Array.from({ length: size }, (_, line) => line);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  // Next.js runs effects again when it shows a kept page; focus only once.
  const focusPending = useRef(focusOnMount);

  useEffect(() => {
    if (focusPending.current) {
      focusPending.current = false;
      buttons.current[selected]?.focus();
    }
  }, [selected]);

  function handleKeyDown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const next = nextGridIndex(selected, event.key, size, size * size);
    if (next !== null) {
      event.preventDefault();
      // Focusing a cell selects it.
      buttons.current[next]?.focus();
    } else if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      onNumber(EMPTY);
    } else if (/^[1-9]$/.test(event.key) && Number(event.key) <= size) {
      onNumber(Number(event.key));
    }
  }

  return (
    <div
      onKeyDown={handleKeyDown}
      className="game-board flex touch-manipulation flex-col gap-4 [--board-extra:8rem] short:[--board-extra:6.5rem]"
    >
      <div className="relative">
        <div
          role="grid"
          aria-label={`Sudoku, ${size} by ${size}`}
          aria-describedby={describedBy}
          className={`flex aspect-square flex-col gap-1 rounded-3xl max-sm:gap-0.5 max-sm:rounded-2xl max-sm:bg-outline! max-sm:p-1! ${trayClasses}`}
        >
          {lines.map((row) => (
            <div
              key={row}
              role="row"
              className={`flex min-h-0 flex-1 gap-1 max-sm:gap-0.5 ${row > 0 && row % boxRows === 0 ? "mt-2 max-sm:mt-1" : ""}`}
            >
              {lines.map((column) => {
                const index = row * size + column;
                const number = game.cells[index];
                const isSelected = index === selected;
                const conflict = conflicts.has(index);
                return (
                  <div
                    key={column}
                    role="gridcell"
                    aria-selected={isSelected}
                    className={`min-w-0 flex-1 ${
                      column > 0 && column % boxColumns === 0
                        ? "ml-2 max-sm:ml-1"
                        : ""
                    }`}
                  >
                    <button
                      ref={(element) => {
                        buttons.current[index] = element;
                      }}
                      type="button"
                      data-tone="learn"
                      tabIndex={isSelected ? 0 : -1}
                      aria-label={cellLabel(game, index, conflict)}
                      onClick={(event) => {
                        // Safari does not focus a button that is clicked.
                        event.currentTarget.focus();
                        onSelect(index);
                      }}
                      onFocus={() => onSelect(index)}
                      className={`relative h-full w-full cursor-pointer scroll-mt-20 border-2 border-edge text-2xl tabular-nums max-sm:rounded-lg max-sm:border @md:text-4xl ${pieceClasses} ${
                        lockReason(game, index) === null
                          ? "font-medium max-sm:font-bold"
                          : "font-extrabold"
                      } ${
                        isSelected
                          ? "bg-tone text-tone-ink inset-ring-3 inset-ring-tone-ink max-sm:bg-action max-sm:text-on-action"
                          : `${game.start[index] === EMPTY ? "bg-surface" : "bg-canvas max-sm:bg-surface"} ${
                              conflict
                                ? "text-danger"
                                : lockReason(game, index) === null
                                  ? "text-ink max-sm:text-accent-ink"
                                  : "text-ink"
                            }`
                      } ${conflict ? "underline decoration-wavy decoration-2 underline-offset-4" : ""}`}
                    >
                      {number === EMPTY ? null : number}
                      {conflict ? (
                        <span
                          aria-hidden="true"
                          className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-danger text-xs font-bold text-on-danger"
                        >
                          !
                        </span>
                      ) : null}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        {/* Lies in the gap between the cells and the number pad, so it covers
            neither and moves nothing. If it needs two lines, it grows up. */}
        <p
          aria-live="polite"
          className="pointer-events-none absolute -bottom-3.5 left-1/2 w-max max-w-full -translate-x-1/2 rounded-[10px] bg-ink px-3 py-0.5 text-center text-sm leading-5 font-semibold text-canvas empty:opacity-0 max-sm:-bottom-4 max-sm:border-2 max-sm:border-outline max-sm:bg-canvas max-sm:py-0 max-sm:leading-4.5 max-sm:text-ink sm:text-base sm:leading-6"
        >
          {message}
        </p>
      </div>
      <div role="group" aria-label="Numbers" className="flex gap-2 sm:gap-3">
        {lines.map((line) => (
          <button
            key={line}
            type="button"
            aria-label={`Write ${line + 1}`}
            onClick={() => onNumber(line + 1)}
            className={`h-12 min-w-0 flex-1 cursor-pointer border-2 border-outline bg-primary text-2xl font-extrabold text-on-accent tabular-nums shadow-hard-sm max-sm:border-[2.5px] max-sm:border-edge max-sm:bg-surface max-sm:text-ink short:h-11 ${pieceClasses}`}
          >
            {line + 1}
          </button>
        ))}
      </div>
    </div>
  );
}
