"use client";

import { useEffect, useRef, useState } from "react";

import { GameFinish } from "@/components/games/GameFinish";
import { GameHeader } from "@/components/games/GameHeader";
import { GameStats } from "@/components/games/GameStats";
import { MemoryBoard } from "@/components/games/MemoryBoard";
import {
  containerClasses,
  focusTargetClasses,
  mainProps,
  secondaryButtonClasses,
} from "@/components/ui";
import { useGameRecords } from "@/hooks/useGameRecords";
import { useStopwatch } from "@/hooks/useStopwatch";
import {
  MEMORY_LAYOUTS,
  closeMismatch,
  createMemoryGame,
  describeFlip,
  flipCard,
  hasMismatch,
  isWon,
  type MemoryGame,
} from "@/lib/games/memory";
import { formatResult } from "@/lib/games/records";
import { MEMORY_SIZES, type GameResult, type MemorySize } from "@/types/games";

/** Long enough to remember two cards that did not match. */
const MISMATCH_MS = 1200;
/** Lets the last pair be seen before the finish screen replaces the board. */
const FINISH_DELAY_MS = 700;

interface Finish {
  result: GameResult;
  isNewBest: boolean;
}

export function MemoryMatchScreen() {
  // Dealt after a press, never while rendering, so server and client agree.
  const [game, setGame] = useState<MemoryGame | null>(null);
  const [round, setRound] = useState(0);
  const [focusBoard, setFocusBoard] = useState(false);
  const [finish, setFinish] = useState<Finish | null>(null);
  const [finishShown, setFinishShown] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const { records, addMemoryResult } = useGameRecords();
  const stopwatch = useStopwatch();
  const sizeHeadingRef = useRef<HTMLHeadingElement>(null);
  const returnToSizes = useRef(false);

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

  useEffect(() => {
    if (finish === null) {
      return undefined;
    }
    const timer = window.setTimeout(
      () => setFinishShown(true),
      FINISH_DELAY_MS,
    );
    return () => window.clearTimeout(timer);
  }, [finish]);

  useEffect(() => {
    if (game === null && returnToSizes.current) {
      returnToSizes.current = false;
      sizeHeadingRef.current?.focus();
    }
  }, [game]);

  function clearRound() {
    stopwatch.reset();
    setFinish(null);
    setFinishShown(false);
  }

  function deal(size: MemorySize, moveFocus: boolean) {
    clearRound();
    setGame(createMemoryGame(size, Math.random));
    setRound((current) => current + 1);
    setFocusBoard(moveFocus);
    setAnnouncement("New cards dealt.");
  }

  function changeSize() {
    clearRound();
    setGame(null);
    setAnnouncement("");
    returnToSizes.current = true;
  }

  function handleFlip(index: number) {
    if (game === null) {
      return;
    }
    const next = flipCard(game, index);
    if (next === game) {
      return;
    }
    stopwatch.start();
    setGame(next);
    setAnnouncement(describeFlip(next, index));
    if (isWon(next)) {
      const result = { moves: next.moves, timeMs: stopwatch.stop() };
      setFinish({ result, isNewBest: addMemoryResult(next.size, result) });
    }
  }

  const changeSizeButton = (
    <button
      type="button"
      onClick={changeSize}
      className={secondaryButtonClasses}
    >
      Change size
    </button>
  );

  return (
    <main {...mainProps} className={`${containerClasses} gap-6`}>
      <GameHeader
        title="Memory Match"
        onRestart={
          game && !finishShown ? () => deal(game.size, false) : undefined
        }
      />
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {game === null ? (
        <section aria-labelledby="memory-size" className="flex flex-col gap-4">
          <h2
            ref={sizeHeadingRef}
            id="memory-size"
            tabIndex={-1}
            className={`w-fit text-2xl font-bold tracking-tight text-ink ${focusTargetClasses}`}
          >
            Choose a size
          </h2>
          <p className="text-base leading-relaxed text-muted">
            Turn over two cards at a time and find every pair. The clock starts
            with your first card.
          </p>
          <ul className="flex flex-col gap-3">
            {MEMORY_SIZES.map((size) => {
              const { label, columns, rows } = MEMORY_LAYOUTS[size];
              const best = records.memory[size];
              return (
                <li key={size}>
                  <button
                    type="button"
                    onClick={() => deal(size, true)}
                    className={`${secondaryButtonClasses} w-full flex-wrap justify-between! gap-x-4 gap-y-0 rounded-3xl! py-3 text-left`}
                  >
                    <span>
                      {label}{" "}
                      <span className="font-normal text-muted">
                        {columns * rows} cards
                      </span>
                    </span>
                    <span className="font-normal text-muted">
                      {best ? `Best: ${formatResult(best)}` : "No best yet"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : finish && finishShown ? (
        <GameFinish
          result={finish.result}
          best={records.memory[game.size] ?? finish.result}
          isNewBest={finish.isNewBest}
          level={MEMORY_LAYOUTS[game.size].label}
          tone="relax"
          onPlayAgain={() => deal(game.size, true)}
          extraActions={changeSizeButton}
        />
      ) : (
        <>
          <GameStats elapsedMs={stopwatch.elapsedMs} moves={game.moves} />
          <MemoryBoard
            key={round}
            game={game}
            onFlip={handleFlip}
            focusOnMount={focusBoard}
          />
          <div>{changeSizeButton}</div>
        </>
      )}
    </main>
  );
}
