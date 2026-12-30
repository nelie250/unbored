"use client";

import { useId, useState } from "react";

import { GameFinish } from "@/components/games/GameFinish";
import { GameHeader } from "@/components/games/GameHeader";
import { GameStats } from "@/components/games/GameStats";
import { LevelPicker } from "@/components/games/LevelPicker";
import { TileSlideBoard } from "@/components/games/TileSlideBoard";
import {
  containerClasses,
  mainProps,
  secondaryButtonClasses,
} from "@/components/ui";
import { useGameSession } from "@/hooks/useGameSession";
import {
  TILE_SLIDE_LAYOUTS,
  createTileSlideGame,
  isSolved,
  moveInDirection,
  moveTile,
  type TileSlideGame,
} from "@/lib/games/tile-slide";
import { TILE_SLIDE_SIZES, type TileSlideSize } from "@/types/games";

export function TileSlideScreen() {
  // Mixed after a press, never while rendering, so server and client agree.
  const [game, setGame] = useState<TileSlideGame | null>(null);
  const [round, setRound] = useState(0);
  const [focusBoard, setFocusBoard] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const session = useGameSession("tileSlide");
  const helpId = useId();

  function deal(size: TileSlideSize, moveFocus: boolean) {
    session.reset();
    setGame(createTileSlideGame(size, session.random));
    setRound((current) => current + 1);
    setFocusBoard(moveFocus);
    setAnnouncement("");
  }

  function changeSize() {
    session.reset();
    setGame(null);
    setAnnouncement("");
  }

  function play(next: TileSlideGame) {
    if (next === game) {
      return;
    }
    session.startClock();
    setGame(next);
    if (isSolved(next.tiles)) {
      setAnnouncement(
        `Solved in ${next.moves} ${next.moves === 1 ? "move" : "moves"}`,
      );
      session.complete(next.size, (timeMs) => ({ moves: next.moves, timeMs }));
    }
  }

  const changeSizeButton = session.fixedLevel ? null : (
    <button
      type="button"
      onClick={changeSize}
      className={secondaryButtonClasses}
    >
      Change size
    </button>
  );

  const help = (
    <div
      id={helpId}
      className="flex flex-col gap-2 text-base leading-relaxed text-muted"
    >
      <p>
        Put the tiles in order, with the space last. Tap a tile next to the
        space to slide it.
      </p>
      <p>
        With a keyboard, a tile slides the way the arrow points: the right arrow
        moves the tile on the left of the space to the right.
      </p>
    </div>
  );

  return (
    <main {...mainProps} className={`${containerClasses} gap-6`}>
      <GameHeader
        title="Tile Slide"
        onRestart={
          game && !session.finish ? () => deal(game.size, false) : undefined
        }
      />
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {game === null ? (
        <LevelPicker
          options={TILE_SLIDE_SIZES.map((size) => {
            const { label, columns } = TILE_SLIDE_LAYOUTS[size];
            return {
              id: size,
              label,
              detail: `${columns} by ${columns}`,
              best: session.bests[size],
            };
          })}
          onChoose={(size) => deal(size, true)}
          focusOnMount={round > 0}
        >
          {help}
        </LevelPicker>
      ) : session.finish ? (
        <GameFinish
          result={session.finish.result}
          best={session.bests[game.size]}
          isNewBest={session.finish.isNewBest}
          level={TILE_SLIDE_LAYOUTS[game.size].label}
          tone="explore"
          onPlayAgain={() => deal(game.size, true)}
          extraActions={changeSizeButton}
        />
      ) : (
        <>
          <GameStats
            elapsedMs={session.elapsedMs}
            counts={[{ label: "Moves", value: game.moves }]}
          />
          <TileSlideBoard
            key={round}
            game={game}
            onTile={(tile) => play(moveTile(game, tile))}
            onSlide={(direction) => play(moveInDirection(game, direction))}
            describedBy={helpId}
            focusOnMount={focusBoard}
          />
          {help}
          <div>{changeSizeButton}</div>
        </>
      )}
    </main>
  );
}
