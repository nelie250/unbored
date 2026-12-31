import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";

import { CheckIcon, SparklesIcon } from "@/components/Icons";
import { MemoryFace, memoryFaceTone } from "@/components/games/MemoryFace";
import {
  pieceFocusClasses,
  pieceRadiusClasses,
} from "@/components/games/pieces";
import { nextGridIndex } from "@/lib/games/grid";
import { MEMORY_LAYOUTS, cardLabel, type MemoryGame } from "@/lib/games/memory";

interface MemoryBoardProps {
  game: MemoryGame;
  onFlip: (index: number) => void;
  /** Focuses the first card, for when the button that dealt it has gone. */
  focusOnMount: boolean;
}

/**
 * The cards, as a grid with one Tab stop: arrow keys move between cards.
 * Matched cards stay focusable so that nobody loses their place.
 */
export function MemoryBoard({ game, onFlip, focusOnMount }: MemoryBoardProps) {
  const { columns, rows } = MEMORY_LAYOUTS[game.size];
  const [activeIndex, setActiveIndex] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (focusOnMount) {
      buttons.current[0]?.focus();
    }
  }, [focusOnMount]);

  function handleKeyDown(event: KeyboardEvent, index: number) {
    const next = nextGridIndex(index, event.key, columns, game.cards.length);
    if (next === null) {
      return;
    }
    event.preventDefault();
    buttons.current[next]?.focus();
  }

  return (
    <div
      role="grid"
      aria-label="Memory cards"
      style={{ "--board-ratio": columns / rows } as CSSProperties}
      className="game-board flex flex-col gap-2 sm:gap-3"
    >
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} role="row" className="flex gap-2 sm:gap-3">
          {Array.from({ length: columns }, (_, column) => {
            const index = row * columns + column;
            const card = game.cards[index];
            const faceUp = card.matched || game.open.includes(index);
            return (
              <div key={column} role="gridcell" className="min-w-0 flex-1">
                <button
                  ref={(element) => {
                    buttons.current[index] = element;
                  }}
                  type="button"
                  tabIndex={index === activeIndex ? 0 : -1}
                  aria-label={cardLabel(game, index)}
                  aria-disabled={faceUp || undefined}
                  onClick={() => onFlip(index)}
                  onFocus={() => setActiveIndex(index)}
                  onKeyDown={(event) => handleKeyDown(event, index)}
                  className={`memory-card block aspect-square w-full cursor-pointer shadow-hard-sm aria-disabled:cursor-default ${pieceRadiusClasses} ${pieceFocusClasses}`}
                >
                  <span
                    aria-hidden="true"
                    data-face-up={faceUp}
                    className="memory-card__inner rounded-[inherit]"
                  >
                    <span className="memory-card__side border-2 border-outline bg-primary text-on-accent">
                      <SparklesIcon className="h-1/3 w-1/3" />
                    </span>
                    <span
                      data-tone={memoryFaceTone(card.face)}
                      className="memory-card__side memory-card__side--face border-2 border-outline bg-tone"
                    >
                      <MemoryFace face={card.face} />
                      {card.matched ? (
                        <CheckIcon className="absolute top-1 right-1 h-4 w-4 rounded-full bg-tone-ink p-0.5 text-tone sm:h-6 sm:w-6 sm:p-1" />
                      ) : null}
                    </span>
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
