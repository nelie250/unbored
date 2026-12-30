import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { nextGridIndex } from "@/lib/games/grid";
import {
  LIGHTS_LAYOUTS,
  lightLabel,
  type LightsGame,
} from "@/lib/games/lights";

/** A lit window shows a lamp, a dark one a moon, so colour is not needed. */
function WindowPicture({ on }: { on: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="relative h-3/5 w-3/5"
    >
      {on ? (
        <>
          <path d="M8.500 4h7l3 8h-13z" fill="currentColor" />
          <path d="M12 12v7" />
          <path d="M8 20h8" />
        </>
      ) : (
        <path d="M18.500 14.500a7.500 7.500 0 0 1-9-9 7.500 7.500 0 1 0 9 9z" />
      )}
    </svg>
  );
}

interface LightsBoardProps {
  game: LightsGame;
  onPress: (index: number) => void;
  /** Id of the help text. */
  describedBy: string;
  /** Focuses the first window, for when the button that dealt it has gone. */
  focusOnMount: boolean;
}

/** The house: a grid of windows with one Tab stop. Arrow keys move focus. */
export function LightsBoard({
  game,
  onPress,
  describedBy,
  focusOnMount,
}: LightsBoardProps) {
  const { columns } = LIGHTS_LAYOUTS[game.size];
  const lines = Array.from({ length: columns }, (_, line) => line);
  const [activeIndex, setActiveIndex] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  // Next.js runs effects again when it shows a kept page; focus only once.
  const focusPending = useRef(focusOnMount);

  useEffect(() => {
    if (focusPending.current) {
      focusPending.current = false;
      buttons.current[0]?.focus();
    }
  }, []);

  function handleKeyDown(event: KeyboardEvent, index: number) {
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const next = nextGridIndex(index, event.key, columns, game.lights.length);
    if (next !== null) {
      event.preventDefault();
      buttons.current[next]?.focus();
    }
  }

  return (
    <div className="game-board touch-manipulation [--board-extra:2.5rem]">
      <svg
        viewBox="0 0 100 12"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
        className="block h-10 w-full fill-primary"
      >
        <path d="M0 12 12 0H88L100 12z" />
      </svg>
      <div
        role="grid"
        aria-label={`Windows, ${columns} by ${columns}`}
        aria-describedby={describedBy}
        className="mx-2 flex flex-col gap-2 rounded-b-3xl border border-line bg-chip p-3 sm:gap-3 sm:p-4"
      >
        {lines.map((row) => (
          <div key={row} role="row" className="flex gap-2 sm:gap-3">
            {lines.map((column) => {
              const index = row * columns + column;
              const on = game.lights[index];
              return (
                <div key={column} role="gridcell" className="min-w-0 flex-1">
                  <button
                    ref={(element) => {
                      buttons.current[index] = element;
                    }}
                    type="button"
                    data-tone="help"
                    aria-pressed={on}
                    aria-label={lightLabel(game, index)}
                    tabIndex={index === activeIndex ? 0 : -1}
                    onClick={() => onPress(index)}
                    onFocus={() => setActiveIndex(index)}
                    onKeyDown={(event) => handleKeyDown(event, index)}
                    className={`relative flex aspect-square w-full cursor-pointer scroll-mt-20 items-center justify-center rounded-xl border border-muted focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none ${
                      on ? "bg-tone text-tone-ink" : "bg-canvas text-muted"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      data-on={on}
                      className="window-glow rounded-[inherit]"
                    />
                    <WindowPicture on={on} />
                    {game.hinted === index ? (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 flex items-start justify-end rounded-[inherit] border-4 border-dashed border-current"
                      >
                        <span className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-sm font-bold text-on-accent">
                          !
                        </span>
                      </span>
                    ) : null}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
