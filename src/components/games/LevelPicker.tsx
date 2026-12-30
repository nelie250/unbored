import { useEffect, useRef, type ReactNode } from "react";

import {
  focusTargetClasses,
  secondaryButtonClasses,
  solidButtonClasses,
} from "@/components/ui";
import { useDailyPuzzle } from "@/hooks/useDailyPuzzle";
import { formatResult } from "@/lib/games/records";
import type { GameResult } from "@/types/games";

interface LevelOption<Level extends string> {
  id: Level;
  label: string;
  /** A short extra, e.g. "12 cards". */
  detail: string;
  best: GameResult | undefined;
}

interface LevelPickerProps<Level extends string> {
  heading?: string;
  /** How to play. */
  children: ReactNode;
  options: readonly LevelOption<Level>[];
  onChoose: (level: Level) => void;
  /** Focuses the heading, for when the button that led here has gone. */
  focusOnMount: boolean;
}

/**
 * Choose a size or level to start, shared by every game. Shows the best for
 * each. The daily puzzle has its level chosen already, so it only needs a start.
 */
export function LevelPicker<Level extends string>({
  heading = "Choose a size",
  children,
  options,
  onChoose,
  focusOnMount,
}: LevelPickerProps<Level>) {
  const daily = useDailyPuzzle();
  const dailyOption = options.find(({ id }) => id === daily?.level);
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
    <section aria-labelledby="game-level" className="flex flex-col gap-4">
      <h2
        ref={headingRef}
        id="game-level"
        tabIndex={-1}
        className={`w-fit text-2xl font-bold tracking-tight text-ink ${focusTargetClasses}`}
      >
        {dailyOption ? "Ready?" : heading}
      </h2>
      <div className="flex max-w-2xl flex-col gap-2 text-base leading-relaxed text-muted">
        {children}
      </div>
      {dailyOption ? (
        <div>
          <button
            type="button"
            onClick={() => onChoose(dailyOption.id)}
            className={solidButtonClasses}
          >
            Start the puzzle
          </button>
        </div>
      ) : (
        <ul className="flex flex-col gap-3 lg:grid lg:auto-cols-fr lg:grid-flow-col">
          {options.map(({ id, label, detail, best }) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => onChoose(id)}
                className={`${secondaryButtonClasses} h-full w-full flex-wrap justify-between! gap-x-4 gap-y-0 rounded-3xl! py-3 text-left`}
              >
                <span>
                  {label}{" "}
                  <span className="font-normal text-muted">{detail}</span>
                </span>
                <span className="font-normal text-muted">
                  {best ? `Best: ${formatResult(best)}` : "No best yet"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
