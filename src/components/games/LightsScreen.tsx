"use client";

import { useId, useState } from "react";

import { GameFinish } from "@/components/games/GameFinish";
import {
  BoardPlaceholder,
  GameLayout,
  GameTable,
} from "@/components/games/GameLayout";
import { GameStats } from "@/components/games/GameStats";
import { hintClasses } from "@/components/games/pieces";
import { LevelControl } from "@/components/games/LevelControl";
import { LightsBoard } from "@/components/games/LightsBoard";
import { secondaryButtonClasses } from "@/components/ui";
import { useFirstGame } from "@/hooks/useFirstGame";
import { useGameSession } from "@/hooks/useGameSession";
import {
  LIGHTS_LAYOUTS,
  allOff,
  createLightsGame,
  restartLights,
  giveHint,
  lightPlace,
  pressLight,
  type LightsGame,
} from "@/lib/games/lights";
import { formatPar, formatTimeAndHints } from "@/lib/games/records";
import type { LightsSize } from "@/types/games";

export function LightsScreen() {
  // Made once the page is ready, never while rendering, so that the server and
  // the browser agree.
  const [game, setGame] = useState<LightsGame | null>(null);
  const [round, setRound] = useState(0);
  const [focusBoard, setFocusBoard] = useState(false);
  /** Shown on the page and announced. */
  const [message, setMessage] = useState("");
  /** How many are still on, for screen readers only. */
  const [progress, setProgress] = useState("");
  const session = useGameSession("goodnightWindows");
  const helpId = useId();

  /** Shows a puzzle that was just dealt, restarted or found in storage. */
  function begin(next: LightsGame, moveFocus: boolean) {
    setGame(next);
    setRound((current) => current + 1);
    setFocusBoard(moveFocus);
    setMessage("");
    setProgress("");
  }

  /** Another puzzle. */
  function deal(size: LightsSize, moveFocus: boolean) {
    // First, because it also starts the daily puzzle's random numbers again.
    session.reset();
    begin(createLightsGame(size, session.random), moveFocus);
  }

  /** The same puzzle from the start. */
  function restart() {
    if (game !== null) {
      const next = restartLights(game);
      session.reset(next);
      begin(next, false);
    }
  }

  useFirstGame(
    "goodnightWindows",
    session.resume,
    (saved) => begin(saved, false),
    (level) => deal(level, false),
  );

  function press(index: number) {
    if (game === null) {
      return;
    }
    const next = pressLight(game, index);
    if (next === game) {
      return;
    }
    session.move(next);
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
    if (next !== game) {
      session.move(next);
      setGame(next);
    }
    if (next.hinted !== null) {
      setMessage(`Hint: press ${lightPlace(next, next.hinted).toLowerCase()}.`);
    }
  }

  return (
    <GameLayout
      title="Goodnight Windows"
      status={progress}
      stats={
        session.finish ? null : (
          <GameStats
            inProgress={session.inProgress}
            onRestart={restart}
            onNew={() => game && deal(game.size, false)}
            elapsedMs={session.elapsedMs}
            counts={[
              { label: "Moves", value: game?.moves ?? 0 },
              { label: "Hints", value: game?.hints ?? 0 },
            ]}
          />
        )
      }
      levels={
        <LevelControl
          game="goodnightWindows"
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
          headline={formatPar(session.finish.result)}
          details={formatTimeAndHints(session.finish.result)}
          result={session.finish.result}
          best={session.bests[game.size]}
          isNewBest={session.finish.isNewBest}
          level={LIGHTS_LAYOUTS[game.size].label}
          tone="help"
          onPlayAgain={() => deal(game.size, true)}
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
            <div className="flex items-center justify-between gap-4">
              {/* On phones a message takes the place of par, so that the row
                  never gets higher. */}
              <div className="flex min-w-0 flex-wrap items-baseline gap-x-4 text-base leading-tight font-semibold text-ink sm:text-lg">
                <p
                  className={`whitespace-nowrap ${message ? "max-sm:hidden" : ""}`}
                >
                  Par: {game.par}
                </p>
                <p aria-live="polite">{message}</p>
              </div>
              <button
                type="button"
                data-tone="relax"
                onClick={hint}
                className={`${secondaryButtonClasses} ${hintClasses}`}
              >
                Hint
              </button>
            </div>
          }
          help={
            <>
              <p>
                Switch off every window. Each press also switches the windows
                above, below, left and right. A lamp means on, a moon means off.
                Par is the fewest presses that can do it.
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
