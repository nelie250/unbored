"use client";

import { useId, useRef, useState } from "react";

import { CrossIcon } from "@/components/Icons";
import { GameFinish } from "@/components/games/GameFinish";
import {
  BoardPlaceholder,
  GameLayout,
  GameTable,
} from "@/components/games/GameLayout";
import { GameStats } from "@/components/games/GameStats";
import { hintClasses } from "@/components/games/pieces";
import { LevelControl } from "@/components/games/LevelControl";
import { PixelBoard } from "@/components/games/PixelBoard";
import { PixelPictureArt } from "@/components/games/PixelPictureArt";
import { Segment, segmentBarClasses } from "@/components/games/Segment";
import { ToggleBox } from "@/components/games/ToggleBox";
import { secondaryButtonClasses } from "@/components/ui";
import { useDailyPuzzle } from "@/hooks/useDailyPuzzle";
import { useFirstGame } from "@/hooks/useFirstGame";
import { useGameSession } from "@/hooks/useGameSession";
import {
  PIXEL_LEVEL_INFO,
  createPixelGame,
  restartPixelGame,
  findMistakes,
  giveHint,
  isSolved,
  nextPicture,
  paintSquares,
  pictureForDay,
  squareLabel,
  type PixelGame,
  type PixelTool,
  type SquareState,
} from "@/lib/games/pixel-picture";
import { readSeenPictures, writeSeenPictures } from "@/lib/storage";
import type { PixelLevel } from "@/types/games";

const NO_MISTAKES: ReadonlySet<number> = new Set();

/** On phones the buttons fit above the tab bar in two rows. */
const controlClasses = `${secondaryButtonClasses} max-sm:min-h-11 max-sm:flex-auto max-sm:bg-surface max-sm:px-3`;

export function PixelPictureScreen() {
  // Made once the page is ready, never while rendering, so that the server and
  // the browser agree.
  const [game, setGame] = useState<PixelGame | null>(null);
  /** The same game for a drag, which can move on before the page is drawn. */
  const latest = useRef<PixelGame | null>(null);
  const [round, setRound] = useState(0);
  const [focusBoard, setFocusBoard] = useState(false);
  const [selected, setSelected] = useState(0);
  const [tool, setTool] = useState<PixelTool>("fill");
  const [showMistakes, setShowMistakes] = useState(false);
  /** For screen readers only: everything it says can also be seen. */
  const [status, setStatus] = useState("");
  const daily = useDailyPuzzle();
  const session = useGameSession("pixelPicture");
  const helpId = useId();

  function show(next: PixelGame) {
    latest.current = next;
    setGame(next);
  }

  /** The day's picture, or one that has not been here yet. */
  function pick(level: PixelLevel) {
    if (daily) {
      return pictureForDay(level, daily.dayKey);
    }
    const { picture, seen } = nextPicture(
      level,
      readSeenPictures(),
      session.random,
    );
    writeSeenPictures(seen);
    return picture;
  }

  /** Shows a puzzle that was just dealt, restarted or found in storage. */
  function begin(next: PixelGame, moveFocus: boolean) {
    show(next);
    setSelected(0);
    setTool("fill");
    setRound((current) => current + 1);
    setFocusBoard(moveFocus);
    setStatus("");
  }

  /** Another puzzle. */
  function deal(level: PixelLevel, moveFocus: boolean) {
    // First, because it also starts the daily puzzle's random numbers again.
    session.reset();
    begin(createPixelGame(level, pick(level)), moveFocus);
  }

  /** The same puzzle from the start. */
  function restart() {
    if (game !== null) {
      const next = restartPixelGame(game);
      session.reset(next);
      begin(next, false);
    }
  }

  useFirstGame(
    "pixelPicture",
    session.resume,
    (saved) => begin(saved, false),
    (level) => deal(level, false),
  );

  /** Shows a changed board, and ends the game when the picture is there. */
  function play(next: PixelGame, text: string) {
    session.move(next);
    show(next);
    if (isSolved(next)) {
      setStatus(`Solved! The picture is: ${next.picture.title}.`);
      session.complete(next.level, (timeMs) => ({
        hints: next.hinted.length,
        timeMs,
      }));
    } else {
      setStatus(text);
    }
  }

  const mistakesIn = (next: PixelGame) =>
    showMistakes ? findMistakes(next) : NO_MISTAKES;

  function paint(
    indexes: readonly number[],
    from: SquareState,
    to: SquareState,
  ) {
    const before = latest.current;
    const last = indexes.at(-1);
    if (before === null || last === undefined || isSolved(before)) {
      return;
    }
    const next = paintSquares(before, indexes, from, to);
    if (next !== before) {
      play(next, squareLabel(next, last, mistakesIn(next).has(last)));
    } else if (before.hinted.includes(last)) {
      setStatus("That square came from a hint, so it stays.");
    }
  }

  function hint() {
    const before = latest.current;
    if (before === null) {
      return;
    }
    const next = giveHint(before, selected);
    const target = next.hinted.at(-1);
    if (next !== before && target !== undefined) {
      setSelected(target);
      play(next, `Hint: ${squareLabel(next, target, false)}.`);
    }
  }

  return (
    <GameLayout
      title="Pixel Picture"
      status={status}
      stats={
        session.finish ? null : (
          <GameStats
            inProgress={session.inProgress}
            onRestart={restart}
            onNew={() => game && deal(game.level, false)}
            elapsedMs={session.elapsedMs}
            counts={[
              {
                label: "Filled",
                value:
                  game?.squares.filter((state) => state === "filled").length ??
                  0,
              },
              { label: "Hints", value: game?.hinted.length ?? 0 },
            ]}
          />
        )
      }
      levels={
        <LevelControl
          game="pixelPicture"
          current={game?.level}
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
          picture={
            <PixelPictureArt level={game.level} picture={game.picture} />
          }
          best={session.bests[game.level]}
          isNewBest={session.finish.isNewBest}
          level={PIXEL_LEVEL_INFO[game.level].label}
          tone="connect"
          onPlayAgain={() => deal(game.level, true)}
        />
      ) : (
        <GameTable
          board={
            <PixelBoard
              key={round}
              game={game}
              tool={tool}
              selected={selected}
              onSelect={setSelected}
              onPaint={paint}
              mistakes={mistakesIn(game)}
              describedBy={helpId}
              focusOnMount={focusBoard}
            />
          }
          controls={
            <div className="flex flex-col gap-[calc(var(--game-gap)/2)] sm:flex-row sm:items-center sm:justify-center sm:gap-3">
              <div
                role="group"
                aria-label="Tap or drag to"
                className={`${segmentBarClasses} whitespace-nowrap sm:shrink-0`}
              >
                <Segment
                  pressed={tool === "fill"}
                  onPress={() => setTool("fill")}
                >
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 rounded-sm bg-current"
                    />
                    Fill
                  </span>
                </Segment>
                <Segment
                  pressed={tool === "mark"}
                  onPress={() => setTool("mark")}
                >
                  <span className="inline-flex items-center gap-2">
                    <CrossIcon strokeWidth={3} className="h-4 w-4" />
                    Mark empty
                  </span>
                </Segment>
              </div>
              <div className="flex gap-2 sm:gap-3">
                <button
                  type="button"
                  data-tone="relax"
                  onClick={hint}
                  className={`${controlClasses} ${hintClasses}`}
                >
                  Hint
                </button>
                <button
                  type="button"
                  aria-pressed={showMistakes}
                  onClick={() => setShowMistakes((shown) => !shown)}
                  className={`${controlClasses} whitespace-nowrap`}
                >
                  <ToggleBox on={showMistakes} />
                  Show mistakes
                </button>
              </div>
            </div>
          }
          help={
            <>
              <p>
                The numbers beside a row or above a column are its groups of
                filled squares, in order. “2 1” means two filled squares, a gap,
                then one more. Fill the right squares to find the picture, and
                mark the ones you know are empty. You never have to guess.
              </p>
              <p>Drag to fill or mark several squares at once.</p>
              <p>
                With a keyboard, move with the arrow keys, press Space to fill
                and X to mark a square as empty.
              </p>
            </>
          }
          helpId={helpId}
          level={PIXEL_LEVEL_INFO[game.level].label}
          best={session.bests[game.level]}
        />
      )}
    </GameLayout>
  );
}
