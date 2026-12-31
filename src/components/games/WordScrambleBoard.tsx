import { useEffect, useRef, type ReactNode } from "react";

import { pieceClasses, trayClasses } from "@/components/games/pieces";
import { focusTargetClasses } from "@/components/ui";
import type { WordScrambleGame } from "@/lib/games/word-scramble";

/** As wide as the word allows; square from `sm` up, where there is room. */
const tileClasses = `h-12 max-w-16 min-w-0 flex-1 border-2 text-2xl font-extrabold uppercase sm:aspect-square sm:h-auto sm:max-w-20 sm:text-4xl ${pieceClasses}`;

const tileButtonClasses = `${tileClasses} cursor-pointer border-outline bg-tone text-tone-ink sm:shadow-hard-sm`;

/** A place without a letter. */
const emptyClasses = "border-dashed border-muted!";

interface WordScrambleBoardProps {
  game: WordScrambleGame;
  onPlace: (id: number) => void;
  onTakeBack: (id: number) => void;
  /** Goes up with every wrong answer, which shakes the answer. */
  wrongCount: number;
  /** Shown beside the heading and announced. */
  message: ReactNode;
  /** Id of the help text. */
  describedBy: string;
  /** Focuses the heading, for when the button that dealt the word has gone. */
  focusOnMount: boolean;
}

/** The answer so far above the scrambled letters. */
export function WordScrambleBoard({
  game,
  onPlace,
  onTakeBack,
  wrongCount,
  message,
  describedBy,
  focusOnMount,
}: WordScrambleBoardProps) {
  const { word, order, placed } = game.puzzle;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const previous = useRef<WordScrambleGame | null>(null);

  // A pressed button can disappear: Play again, a letter that was taken
  // back, or the letters of the last word. Then focus goes to that letter's tile, or to
  // the heading. Next.js runs effects again when it shows a kept page, which
  // must not take focus, so each game state is handled once.
  useEffect(() => {
    const before = previous.current;
    if (before === game) {
      return;
    }
    previous.current = game;
    if (
      document.activeElement !== document.body ||
      (before === null && !focusOnMount)
    ) {
      return;
    }
    const returned =
      before?.words === game.words && before.index === game.index
        ? before.puzzle.placed.find((id) => !placed.includes(id))
        : undefined;
    const tile = boardRef.current?.querySelector<HTMLButtonElement>(
      `button[data-letter="${returned}"]`,
    );
    (tile ?? headingRef.current)?.focus({ preventScroll: before !== null });
  }, [game, placed, focusOnMount]);

  return (
    <div
      ref={boardRef}
      data-tone="learn"
      className="mx-auto flex w-full max-w-160 touch-manipulation flex-col gap-4"
    >
      {/* High enough for a message of two lines, so nothing below it moves. */}
      <div className="flex min-h-10 items-center justify-between gap-3">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className={`shrink-0 text-xl font-bold tracking-tight text-ink sm:text-2xl ${focusTargetClasses}`}
        >
          Word {game.index + 1} of {game.words.length}
        </h2>
        <div
          aria-live="polite"
          className="text-right text-sm leading-5 font-semibold text-ink sm:text-lg"
        >
          {message}
        </div>
      </div>
      <div key={game.index} className="flex flex-col gap-4">
        <div
          role="group"
          aria-label={`Your answer, ${placed.length} of ${word.length} letters`}
          aria-describedby={describedBy}
          data-shake={wrongCount === 0 ? undefined : wrongCount % 2}
          className={`word-answer flex justify-center gap-1 rounded-3xl sm:gap-2 ${trayClasses}`}
        >
          {order.map((_, slot) => {
            const id = placed.at(slot);
            return id === undefined ? (
              <span
                key={slot}
                aria-hidden="true"
                className={`${tileClasses} ${emptyClasses}`}
              />
            ) : (
              <button
                key={slot}
                type="button"
                aria-label={`Letter ${word[id].toUpperCase()}`}
                onClick={() => onTakeBack(id)}
                className={tileButtonClasses}
              >
                {word[id]}
              </button>
            );
          })}
        </div>
        <div
          role="group"
          aria-label="Letters to use"
          className="flex justify-center gap-1 p-2 sm:gap-2 sm:p-3"
        >
          {order.map((id) => {
            // A used tile stays as an empty button, so focus is not lost.
            const used = placed.includes(id);
            return (
              <button
                key={id}
                type="button"
                data-letter={id}
                aria-label={`Letter ${word[id].toUpperCase()}${used ? ", used" : ""}`}
                aria-disabled={used || undefined}
                tabIndex={used ? -1 : 0}
                onClick={() => onPlace(id)}
                className={`${tileButtonClasses} aria-disabled:cursor-default ${used ? `${emptyClasses} bg-transparent! shadow-none!` : ""}`}
              >
                {used ? null : word[id]}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
