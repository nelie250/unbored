import { useEffect, useRef, type KeyboardEvent } from "react";

import { nextGridIndex } from "@/lib/games/grid";
import {
  EMPTY,
  SUDOKU_LEVEL_INFO,
  cellLabel,
  lockReason,
  type SudokuGame,
} from "@/lib/games/sudoku";

const focusClasses =
  "focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none";

interface SudokuBoardProps {
  game: SudokuGame;
  selected: number;
  onSelect: (index: number) => void;
  /** Writes in the selected cell; `EMPTY` clears it. */
  onNumber: (number: number) => void;
  /** Cells to mark as repeated. */
  conflicts: ReadonlySet<number>;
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
      className={`flex w-full touch-manipulation flex-col gap-4 ${
        size === 4 ? "max-w-xs" : "max-w-md"
      }`}
    >
      <div
        role="grid"
        aria-label={`Sudoku, ${size} by ${size}`}
        aria-describedby={describedBy}
        className="flex flex-col gap-1 rounded-3xl border border-line bg-chip p-2"
      >
        {lines.map((row) => (
          <div
            key={row}
            role="row"
            className={`flex gap-1 ${row > 0 && row % boxRows === 0 ? "mt-2" : ""}`}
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
                    column > 0 && column % boxColumns === 0 ? "ml-2" : ""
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
                    className={`relative flex aspect-square w-full cursor-pointer scroll-mt-20 items-center justify-center rounded-xl border border-muted text-2xl tabular-nums sm:text-3xl ${focusClasses} ${
                      lockReason(game, index) === null
                        ? "font-medium"
                        : "font-extrabold"
                    } ${
                      isSelected
                        ? "bg-tone text-tone-ink inset-ring-3 inset-ring-tone-ink"
                        : `${game.start[index] === EMPTY ? "bg-surface" : "bg-canvas"} ${
                            conflict ? "text-danger" : "text-ink"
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
      <div role="group" aria-label="Numbers" className="flex gap-1.5 sm:gap-2">
        {lines.map((line) => (
          <button
            key={line}
            type="button"
            aria-label={`Write ${line + 1}`}
            onClick={() => onNumber(line + 1)}
            className={`flex h-12 min-w-0 flex-1 cursor-pointer items-center justify-center rounded-xl bg-primary text-2xl font-bold text-on-accent tabular-nums ${focusClasses}`}
          >
            {line + 1}
          </button>
        ))}
      </div>
    </div>
  );
}
