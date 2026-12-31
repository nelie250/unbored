import {
  useEffect,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";

import { CrossIcon } from "@/components/Icons";
import { pieceFocusClasses } from "@/components/games/pieces";
import { nextGridIndex } from "@/lib/games/grid";
import {
  PIXEL_LEVEL_INFO,
  clueLabel,
  finishedLines,
  squareAt,
  squareLabel,
  squaresBetween,
  stateAfter,
  type Clue,
  type PixelGame,
  type PixelTool,
  type SquareState,
} from "@/lib/games/pixel-picture";

/** A click this soon after a tap or drag is part of it. */
const SAME_TAP_MS = 500;

interface PixelBoardProps {
  game: PixelGame;
  tool: PixelTool;
  /** The square that Tab goes to, and that a hint looks at first. */
  selected: number;
  onSelect: (index: number) => void;
  /** Turns the squares that are `from` into `to`. */
  onPaint: (
    indexes: readonly number[],
    from: SquareState,
    to: SquareState,
  ) => void;
  /** Squares to show as mistakes. */
  mistakes: ReadonlySet<number>;
  /** Id of the help text. */
  describedBy: string;
  /** Focuses the first square, for when the button that dealt it has gone. */
  focusOnMount: boolean;
}

/**
 * The clues around a grid of squares with one Tab stop. A tap, or a drag over
 * several squares, uses the chosen tool; Space fills and X marks.
 */
export function PixelBoard({
  game,
  tool,
  selected,
  onSelect,
  onPaint,
  mistakes,
  describedBy,
  focusOnMount,
}: PixelBoardProps) {
  const { size } = PIXEL_LEVEL_INFO[game.level];
  const lines = Array.from({ length: size }, (_, line) => line);
  const finished = finishedLines(game);
  const gridRef = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  /** The drag going on, with the last square it was over. */
  const drag = useRef<{
    last: number | null;
    from: SquareState;
    to: SquareState;
  } | null>(null);
  const lastPointer = useRef(-Infinity);
  // Next.js runs effects again when it shows a kept page; focus only once.
  const focusPending = useRef(focusOnMount);

  useEffect(() => {
    if (focusPending.current) {
      focusPending.current = false;
      buttons.current[0]?.focus();
    }
  }, []);

  function press(index: number, using: PixelTool) {
    const from = game.squares[index];
    onPaint([index], from, stateAfter(from, using));
  }

  function handlePointerDown(event: PointerEvent) {
    const square = (event.target as Element).closest<HTMLElement>(
      "[data-square]",
    );
    if (!event.isPrimary || event.button !== 0 || square === null) {
      return;
    }
    lastPointer.current = event.timeStamp;
    const index = Number(square.dataset.square);
    const from = game.squares[index];
    // A square from a hint cannot change, so it starts no drag either.
    drag.current = game.hinted.includes(index)
      ? null
      : { last: index, from, to: stateAfter(from, tool) };
    // Safari does not focus a button that is pressed.
    square.focus({ preventScroll: true });
    press(index, tool);
  }

  function handlePointerMove(event: PointerEvent) {
    const current = drag.current;
    const grid = gridRef.current;
    if (!event.isPrimary || current === null || grid === null) {
      return;
    }
    if (event.buttons === 0) {
      // Let go outside the grid.
      drag.current = null;
      return;
    }
    // A finger keeps sending its moves to the square it started on, so the
    // square under it comes from its place.
    const { left, top, width, height } = grid.getBoundingClientRect();
    const index = squareAt(
      event.clientX - left,
      event.clientY - top,
      width,
      height,
      size,
    );
    if (index !== null && index !== current.last) {
      onPaint(
        current.last === null
          ? [index]
          : squaresBetween(current.last, index, size),
        current.from,
        current.to,
      );
    }
    current.last = index;
  }

  function endDrag(event: PointerEvent) {
    if (event.isPrimary) {
      lastPointer.current = event.timeStamp;
      drag.current = null;
    }
  }

  /** For Enter, and for screen readers, which click without a pointer. */
  function handleClick(event: MouseEvent, index: number) {
    if (
      event.detail === 0 ||
      event.timeStamp - lastPointer.current > SAME_TAP_MS
    ) {
      press(index, tool);
    }
  }

  function handleKeyDown(event: KeyboardEvent, index: number) {
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const next = nextGridIndex(index, event.key, size, size * size);
    if (next !== null) {
      event.preventDefault();
      buttons.current[next]?.focus();
    } else if (event.key === " " || event.key.toLowerCase() === "x") {
      event.preventDefault();
      if (!event.repeat) {
        press(index, event.key === " " ? "fill" : "mark");
      }
    }
  }

  return (
    <div
      role="group"
      aria-label={`Picture, ${size} by ${size}`}
      // Only as much room above the columns as their longest clue needs.
      style={
        {
          "--clue-count": Math.max(
            ...game.columnClues.map((clue) => clue.length),
          ),
          "--clue-line": size === 5 ? "1.25rem" : "0.9375rem",
        } as CSSProperties
      }
      className="game-board grid grid-cols-[var(--clue-width)_minmax(0,1fr)] grid-rows-[var(--clue-height)_auto] select-none [--board-extra:8.25rem] [--clue-height:calc(var(--clue-count)*var(--clue-line)+0.25rem)] [--clue-width:3rem] sm:[--board-extra:5.5rem] sm:[--clue-height:calc(var(--clue-count)*1.375rem+1rem)] sm:[--clue-width:5rem]"
    >
      <ul
        role="list"
        aria-label="Column clues"
        className="col-start-2 grid auto-cols-fr grid-flow-col"
      >
        {lines.map((column) => (
          <ClueItem
            key={column}
            id={`${describedBy}-column-${column}`}
            line="Column"
            index={column}
            clue={game.columnClues[column]}
            finished={finished.columns[column]}
            large={size === 5}
          />
        ))}
      </ul>
      <ul
        role="list"
        aria-label="Row clues"
        className="col-start-1 row-start-2 grid auto-rows-fr"
      >
        {lines.map((row) => (
          <ClueItem
            key={row}
            id={`${describedBy}-row-${row}`}
            line="Row"
            index={row}
            clue={game.rowClues[row]}
            finished={finished.rows[row]}
            large={size === 5}
          />
        ))}
      </ul>
      <div className="relative col-start-2 row-start-2">
        <div
          ref={gridRef}
          role="grid"
          aria-label="Squares"
          aria-describedby={describedBy}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={() => {
            if (drag.current !== null) {
              drag.current.last = null;
            }
          }}
          className="flex aspect-square touch-none flex-col rounded-sm outline-[2.5px] outline-edge sm:rounded-lg"
        >
          {lines.map((row) => (
            <div key={row} role="row" className="flex min-h-0 flex-1">
              {lines.map((column) => {
                const index = row * size + column;
                return (
                  <div key={column} role="gridcell" className="min-w-0 flex-1">
                    <button
                      ref={(element) => {
                        buttons.current[index] = element;
                      }}
                      type="button"
                      data-square={index}
                      tabIndex={index === selected ? 0 : -1}
                      aria-label={squareLabel(game, index, mistakes.has(index))}
                      aria-describedby={`${describedBy}-row-${row} ${describedBy}-column-${column}`}
                      onClick={(event) => handleClick(event, index)}
                      onFocus={() => onSelect(index)}
                      onKeyDown={(event) => handleKeyDown(event, index)}
                      onKeyUp={(event) => {
                        // Firefox would also click when Space is let go.
                        if (event.key === " ") {
                          event.preventDefault();
                        }
                      }}
                      className={`relative flex h-full w-full cursor-pointer scroll-mt-20 items-center justify-center rounded-sm border focus-visible:z-10 sm:rounded-lg ${pieceFocusClasses} ${squareClasses(game.squares[index], mistakes.has(index))}`}
                    >
                      <SquareSign
                        state={game.squares[index]}
                        mistake={mistakes.has(index)}
                        hinted={game.hinted.includes(index)}
                        latest={game.hinted.at(-1) === index}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        {/* Lines through the middle make larger pictures easier to count. */}
        {size > 5 ? (
          <span aria-hidden="true" className="pointer-events-none">
            <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-ink" />
            <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-ink" />
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** Filled is solid, marked has a cross, and a mistake has a "!". */
function squareClasses(state: SquareState, mistake: boolean): string {
  if (state === "filled") {
    return mistake
      ? "border-danger bg-danger text-on-danger"
      : // The border keeps neighbours apart, so that they can be counted.
        "border-canvas bg-primary text-on-accent";
  }
  return mistake
    ? "border-2 border-danger bg-canvas text-danger"
    : `border-muted text-ink ${state === "marked" ? "bg-canvas" : "bg-surface"}`;
}

function SquareSign({
  state,
  mistake,
  hinted,
  latest,
}: {
  state: SquareState;
  mistake: boolean;
  hinted: boolean;
  latest: boolean;
}) {
  if (mistake) {
    return <span className="text-base font-extrabold sm:text-2xl">!</span>;
  }
  if (state === "marked") {
    return <CrossIcon strokeWidth={3} className="h-3/5 w-3/5" />;
  }
  if (!hinted) {
    return null;
  }
  // The newest hint stands out more, so it is easy to find.
  return latest ? (
    <span className="absolute inset-1 rounded-[inherit] border-2 border-dashed border-current" />
  ) : (
    <span className="h-1.5 w-1.5 rounded-full bg-current" />
  );
}

interface ClueItemProps {
  id: string;
  line: "Row" | "Column";
  index: number;
  clue: Clue;
  finished: boolean;
  /** Easy has short clues, so there is room for larger numbers. */
  large: boolean;
}

/** One clue. It fades, and is crossed out, when its line is right. */
function ClueItem({ id, line, index, clue, finished, large }: ClueItemProps) {
  const row = line === "Row";
  return (
    <li
      className={`relative flex min-h-0 min-w-0 ${
        row
          ? "items-center justify-end pr-0.5 sm:pr-2"
          : "items-end justify-center pb-0.5 sm:pb-2"
      }`}
    >
      <span id={id} className="sr-only">
        {clueLabel(line, index, clue, finished)}
      </span>
      <span
        aria-hidden="true"
        data-finished={finished}
        className={`flex items-center justify-center rounded-md tabular-nums ${
          row
            ? `h-4/5 min-w-5 sm:min-w-8 sm:gap-2 sm:px-2 ${clue.length > 3 ? "gap-1" : "gap-1.5 px-0.5"}`
            : "min-h-5 w-4/5 flex-col sm:min-h-8 sm:py-1"
        } ${large ? "text-lg leading-5" : "text-sm leading-3.75"} sm:text-lg sm:leading-5.5 ${
          finished
            ? "font-normal text-muted line-through"
            : "bg-chip font-bold text-ink"
        }`}
      >
        {(clue.length === 0 ? [0] : clue).map((run, place) => (
          <span key={place}>{run}</span>
        ))}
      </span>
    </li>
  );
}
