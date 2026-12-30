"use client";

import { useId, useState } from "react";

import { GameFinish } from "@/components/games/GameFinish";
import { GameLayout, GameTable } from "@/components/games/GameLayout";
import { GameStats } from "@/components/games/GameStats";
import { LevelPicker } from "@/components/games/LevelPicker";
import { LightsBoard } from "@/components/games/LightsBoard";
import { secondaryButtonClasses } from "@/components/ui";
import { useGameSession } from "@/hooks/useGameSession";
import {
  LIGHTS_LAYOUTS,
  allOff,
  createLightsGame,
  giveHint,
  lightPlace,
  pressLight,
  type LightsGame,
} from "@/lib/games/lights";
import { formatPar, formatTimeAndHints } from "@/lib/games/records";
import { LIGHTS_SIZES, type LightsSize } from "@/types/games";

export function LightsScreen() {
  // Made after a press, never while rendering, so server and client agree.
  const [game, setGame] = useState<LightsGame | null>(null);
  const [round, setRound] = useState(0);
  const [focusBoard, setFocusBoard] = useState(false);
  /** Shown on the page and announced. */
  const [message, setMessage] = useState("");
  /** How many are still on, for screen readers only. */
  const [progress, setProgress] = useState("");
  const session = useGameSession("goodnightWindows");
  const helpId = useId();

  function deal(size: LightsSize, moveFocus: boolean) {
    session.reset();
    session.startClock();
    setGame(createLightsGame(size, session.random));
    setRound((current) => current + 1);
    setFocusBoard(moveFocus);
    setMessage("");
    setProgress("");
  }

  function changeSize() {
    session.reset();
    setGame(null);
    setMessage("");
    setProgress("");
  }

  function press(index: number) {
    if (game === null) {
      return;
    }
    const next = pressLight(game, index);
    if (next === game) {
      return;
    }
    setGame(next);
    if (allOff(next.lights)) {
      setProgress("");
      setMessage(`${formatPar(next)}. Goodnight!`);
      session.complete(next.size, (timeMs) => ({
        moves: next.moves,
        par: next.par,
        hints: next.hints,
        timeMs,
      }));
    } else {
      setMessage("");
      setProgress(`${next.lights.filter(Boolean).length} still on`);
    }
  }

  function hint() {
    if (game === null) {
      return;
    }
    const next = giveHint(game);
    setGame(next);
    if (next.hinted !== null) {
      setMessage(`Hint: press ${lightPlace(next, next.hinted).toLowerCase()}.`);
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

  return (
    <GameLayout
      title="Goodnight Windows"
      status={progress}
      stats={
        game === null || session.finish ? null : (
          <GameStats
            onRestart={() => deal(game.size, false)}
            elapsedMs={session.elapsedMs}
            counts={[
              { label: "Moves", value: game.moves },
              { label: "Hints", value: game.hints },
            ]}
          />
        )
      }
    >
      {game === null ? (
        <LevelPicker
          options={LIGHTS_SIZES.map((size) => {
            const { label, columns } = LIGHTS_LAYOUTS[size];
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
          <p>
            It is bedtime, so switch off every window. Pressing one also
            switches the windows above, below, left and right of it. Par is the
            fewest presses that can do it.
          </p>
        </LevelPicker>
      ) : session.finish ? (
        <GameFinish
          headline={formatPar(session.finish.result)}
          details={formatTimeAndHints(session.finish.result)}
          result={session.finish.result}
          best={session.bests[game.size]}
          isNewBest={session.finish.isNewBest}
          level={LIGHTS_LAYOUTS[game.size].label}
          tone="help"
          onPlayAgain={() => deal(game.size, true)}
          extraActions={changeSizeButton}
        />
      ) : (
        <GameTable
          board={
            <LightsBoard
              key={round}
              game={game}
              onPress={press}
              describedBy={helpId}
              focusOnMount={focusBoard}
            />
          }
          controls={
            <>
              <div className="flex flex-wrap items-baseline gap-x-4 text-lg font-semibold text-ink">
                <p>Par: {game.par}</p>
                <p aria-live="polite">{message}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={hint}
                  className={secondaryButtonClasses}
                >
                  Hint
                </button>
                {changeSizeButton}
              </div>
            </>
          }
          help={
            <>
              <p>
                Switch off every window. Each press also switches the windows
                above, below, left and right. A lamp means on, a moon means off.
              </p>
              <p>
                With a keyboard, move with the arrow keys and press Space or
                Enter.
              </p>
            </>
          }
          helpId={helpId}
          level={LIGHTS_LAYOUTS[game.size].label}
          best={session.bests[game.size]}
        />
      )}
    </GameLayout>
  );
}
