"use client";

import { useId, useState } from "react";

import { GameFinish } from "@/components/games/GameFinish";
import { GameHeader } from "@/components/games/GameHeader";
import { GameStats } from "@/components/games/GameStats";
import { LevelPicker } from "@/components/games/LevelPicker";
import { LightsBoard } from "@/components/games/LightsBoard";
import {
  containerClasses,
  mainProps,
  secondaryButtonClasses,
} from "@/components/ui";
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
    <main {...mainProps} className={`${containerClasses} gap-6`}>
      <GameHeader
        title="Goodnight Windows"
        onRestart={
          game && !session.finish ? () => deal(game.size, false) : undefined
        }
      />
      <p role="status" aria-live="polite" className="sr-only">
        {progress}
      </p>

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
          <p className="text-base leading-relaxed text-muted">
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
        <>
          <div className="flex flex-col gap-2">
            <GameStats
              elapsedMs={session.elapsedMs}
              counts={[
                { label: "Moves", value: game.moves },
                { label: "Hints", value: game.hints },
              ]}
            />
            <p className="text-lg font-semibold text-ink">Par: {game.par}</p>
          </div>
          <LightsBoard
            key={round}
            game={game}
            onPress={press}
            describedBy={helpId}
            focusOnMount={focusBoard}
          />
          <p
            aria-live="polite"
            className="min-h-7 text-lg font-semibold text-ink"
          >
            {message}
          </p>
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
          <div
            id={helpId}
            className="flex flex-col gap-2 text-base leading-relaxed text-muted"
          >
            <p>
              Switch off every window. Each press also switches the windows
              above, below, left and right. A lamp means on, a moon means off.
            </p>
            <p>
              With a keyboard, move with the arrow keys and press Space or
              Enter.
            </p>
          </div>
        </>
      )}
    </main>
  );
}
