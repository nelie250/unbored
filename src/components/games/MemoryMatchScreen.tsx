"use client";

import { useEffect, useState } from "react";

import { GameFinish } from "@/components/games/GameFinish";
import {
  BoardPlaceholder,
  GameLayout,
  GameTable,
} from "@/components/games/GameLayout";
import { GameStats } from "@/components/games/GameStats";
import { LevelControl } from "@/components/games/LevelControl";
import { MemoryBoard } from "@/components/games/MemoryBoard";
import { useFirstGame } from "@/hooks/useFirstGame";
import { useGameSession } from "@/hooks/useGameSession";
import {
  MEMORY_LAYOUTS,
  closeMismatch,
  createMemoryGame,
  restartMemory,
  describeFlip,
  flipCard,
  hasMismatch,
  isWon,
  type MemoryGame,
} from "@/lib/games/memory";
import type { MemorySize } from "@/types/games";

/** Long enough to remember two cards that did not match. */
const MISMATCH_MS = 1200;

export function MemoryMatchScreen() {
  // Made once the page is ready, never while rendering, so that the server and
  // the browser agree.
  const [game, setGame] = useState<MemoryGame | null>(null);
  const [round, setRound] = useState(0);
  const [focusBoard, setFocusBoard] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const session = useGameSession("memory");

  useEffect(() => {
    if (game === null || !hasMismatch(game)) {
      return undefined;
    }
    const timer = window.setTimeout(
      () => setGame((current) => current && closeMismatch(current)),
      MISMATCH_MS,
    );
    return () => window.clearTimeout(timer);
  }, [game]);

  /** Shows a puzzle that was just dealt, restarted or found in storage. */
  function begin(next: MemoryGame, moveFocus: boolean) {
    setGame(next);
    setRound((current) => current + 1);
    setFocusBoard(moveFocus);
    setAnnouncement(next.moves === 0 ? "New cards dealt." : "");
  }

  /** Another puzzle. */
  function deal(size: MemorySize, moveFocus: boolean) {
    // First, because it also starts the daily puzzle's random numbers again.
    session.reset();
    begin(createMemoryGame(size, session.random), moveFocus);
  }

  /** The same puzzle from the start. */
  function restart() {
    if (game !== null) {
      const next = restartMemory(game);
      session.reset(next);
      begin(next, false);
    }
  }

  useFirstGame(
    "memory",
    session.resume,
    (saved) => begin(saved, false),
    (level) => deal(level, false),
  );

  function handleFlip(index: number) {
    if (game === null) {
      return;
    }
    const next = flipCard(game, index);
    if (next === game) {
      return;
    }
    session.move(next);
    setGame(next);
    setAnnouncement(describeFlip(next, index));
    if (isWon(next)) {
      session.complete(next.size, (timeMs) => ({ moves: next.moves, timeMs }));
    }
  }

  return (
    <GameLayout
      title="Memory Match"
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
          game="memory"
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
          level={MEMORY_LAYOUTS[game.size].label}
          tone="relax"
          onPlayAgain={() => deal(game.size, true)}
        />
      ) : (
        <GameTable
          board={
            <MemoryBoard
              key={round}
              game={game}
              onFlip={handleFlip}
              focusOnMount={focusBoard}
            />
          }
          help={
            <>
              <p>
                Turn over two cards at a time and find every pair. The clock
                starts with your first card.
              </p>
              <p>
                With a keyboard, move with the arrow keys and press Space or
                Enter.
              </p>
            </>
          }
          level={MEMORY_LAYOUTS[game.size].label}
          best={session.bests[game.size]}
        />
      )}
    </GameLayout>
  );
}
