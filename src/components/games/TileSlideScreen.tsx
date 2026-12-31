"use client";

import { useId, useState } from "react";

import { GameFinish } from "@/components/games/GameFinish";
import {
  BoardPlaceholder,
  GameLayout,
  GameTable,
} from "@/components/games/GameLayout";
import { GameStats } from "@/components/games/GameStats";
import { LevelControl } from "@/components/games/LevelControl";
import { TileSlideBoard } from "@/components/games/TileSlideBoard";
import { useFirstGame } from "@/hooks/useFirstGame";
import { useGameSession } from "@/hooks/useGameSession";
import { formatMoves } from "@/lib/games/records";
import {
  TILE_SLIDE_LAYOUTS,
  createTileSlideGame,
  restartTileSlide,
  isSolved,
  moveInDirection,
  moveTile,
  type TileSlideGame,
} from "@/lib/games/tile-slide";
import type { TileSlideSize } from "@/types/games";

export function TileSlideScreen() {
  // Made once the page is ready, never while rendering, so that the server and
  // the browser agree.
  const [game, setGame] = useState<TileSlideGame | null>(null);
  const [round, setRound] = useState(0);
  const [focusBoard, setFocusBoard] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const session = useGameSession("tileSlide");
  const helpId = useId();

  /** Shows a puzzle that was just dealt, restarted or found in storage. */
  function begin(next: TileSlideGame, moveFocus: boolean) {
    setGame(next);
    setRound((current) => current + 1);
    setFocusBoard(moveFocus);
    setAnnouncement("");
  }

  /** Another puzzle. */
  function deal(size: TileSlideSize, moveFocus: boolean) {
    // First, because it also starts the daily puzzle's random numbers again.
    session.reset();
    begin(createTileSlideGame(size, session.random), moveFocus);
  }

  /** The same puzzle from the start. */
  function restart() {
    if (game !== null) {
      const next = restartTileSlide(game);
      session.reset(next);
      begin(next, false);
    }
  }

  useFirstGame(
    "tileSlide",
    session.resume,
    (saved) => begin(saved, false),
    (level) => deal(level, false),
  );

  function play(next: TileSlideGame) {
    if (next === game) {
      return;
    }
    session.move(next);
    setGame(next);
    if (isSolved(next.tiles)) {
      setAnnouncement(`Solved in ${formatMoves(next.moves)}`);
      session.complete(next.size, (timeMs) => ({ moves: next.moves, timeMs }));
    }
  }

  const help = (
    <>
      <p>
        Put the tiles in order, with the space last. Tap a tile next to the
        space to slide it.
      </p>
      <p>
        With a keyboard, a tile slides the way the arrow points: the right arrow
        moves the tile on the left of the space to the right.
      </p>
    </>
  );

  return (
    <GameLayout
      title="Tile Slide"
      status={announcement}
      stats={
        session.finish ? null : (
          <GameStats
            inProgress={session.inProgress}
            onRestart={restart}
            onNew={() => game && deal(game.size, false)}
            elapsedMs={session.elapsedMs}
            counts={[{ label: "Moves", value: game?.moves ?? 0 }]}
          />
        )
      }
      levels={
        <LevelControl
          game="tileSlide"
          current={game?.size}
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
          best={session.bests[game.size]}
          isNewBest={session.finish.isNewBest}
          level={TILE_SLIDE_LAYOUTS[game.size].label}
          tone="explore"
          onPlayAgain={() => deal(game.size, true)}
        />
      ) : (
        <GameTable
          board={
            <TileSlideBoard
              key={round}
              game={game}
              onTile={(tile) => play(moveTile(game, tile))}
              onSlide={(direction) => play(moveInDirection(game, direction))}
              describedBy={helpId}
              focusOnMount={focusBoard}
            />
          }
          help={help}
          helpId={helpId}
          level={TILE_SLIDE_LAYOUTS[game.size].label}
          best={session.bests[game.size]}
        />
      )}
    </GameLayout>
  );
}
