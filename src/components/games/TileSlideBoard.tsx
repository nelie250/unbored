import { useEffect, useRef, type KeyboardEvent } from "react";

import {
  SPACE,
  TILE_SLIDE_LAYOUTS,
  directionForKey,
  directionForTile,
  tileLabel,
  type SlideDirection,
  type TileSlideGame,
} from "@/lib/games/tile-slide";
import type { Category } from "@/types/activity";

/** One colour for each finished row, so a tile's colour hints at its home. */
const ROW_TONES: readonly Category[] = ["explore", "help", "relax", "create"];

interface TileSlideBoardProps {
  game: TileSlideGame;
  onTile: (tile: number) => void;
  onSlide: (direction: SlideDirection) => void;
  /** Id of the help text. */
  describedBy: string;
  /** Focuses a tile that can move, for when the pressed button has gone. */
  focusOnMount: boolean;
}

/**
 * The tiles in reading order. Arrow keys slide tiles, so Tab moves between the
 * ones that can move. Focus follows the tile that slid.
 */
export function TileSlideBoard({
  game,
  onTile,
  onSlide,
  describedBy,
  focusOnMount,
}: TileSlideBoardProps) {
  const { columns } = TILE_SLIDE_LAYOUTS[game.size];
  const boardRef = useRef<HTMLDivElement>(null);
  const lastTile = game.lastMove?.tile;
  // The move that focus has already followed. Next.js runs effects again when
  // it shows a kept page, which must not take focus.
  const focusedMove = useRef(focusOnMount ? null : game.moves);

  // The slid tile is drawn in a new cell, so its old button has gone.
  useEffect(() => {
    if (focusedMove.current === game.moves) {
      return;
    }
    focusedMove.current = game.moves;
    const selector =
      lastTile === undefined
        ? 'button[tabindex="0"]'
        : `button[data-tile="${lastTile}"]`;
    boardRef.current
      ?.querySelector<HTMLButtonElement>(selector)
      ?.focus({ preventScroll: lastTile !== undefined });
  }, [game.moves, lastTile]);

  function handleKeyDown(event: KeyboardEvent) {
    const direction = directionForKey(event.key);
    if (direction !== null) {
      event.preventDefault();
      onSlide(direction);
    }
  }

  return (
    <div
      ref={boardRef}
      role="group"
      aria-label={`Board, ${columns} by ${columns}`}
      aria-describedby={describedBy}
      onKeyDown={handleKeyDown}
      className={`grid w-full max-w-sm touch-manipulation gap-2 rounded-3xl border border-line bg-chip p-2 ${
        columns === 3 ? "grid-cols-3" : "grid-cols-4"
      }`}
    >
      {game.tiles.map((tile, index) => {
        if (tile === SPACE) {
          return (
            <div key={index} className="aspect-square">
              <span className="sr-only">Empty space</span>
            </div>
          );
        }
        const movable = directionForTile(game, tile) !== null;
        return (
          <div key={index} className="aspect-square">
            <button
              key={tile}
              type="button"
              data-tile={tile}
              data-tone={ROW_TONES[Math.floor((tile - 1) / columns)]}
              data-slid={
                tile === lastTile ? game.lastMove?.direction : undefined
              }
              tabIndex={movable ? 0 : -1}
              aria-label={tileLabel(game, tile)}
              aria-disabled={movable ? undefined : true}
              onClick={() => onTile(tile)}
              className="slide-tile flex h-full w-full cursor-pointer items-center justify-center rounded-2xl border border-line bg-tone text-3xl font-extrabold text-tone-ink tabular-nums focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none aria-disabled:cursor-default sm:text-4xl"
            >
              {tile}
            </button>
          </div>
        );
      })}
    </div>
  );
}
