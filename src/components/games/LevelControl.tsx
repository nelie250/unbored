import { useCallback, useState } from "react";

import { CheckIcon } from "@/components/Icons";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useDailyPuzzle } from "@/hooks/useDailyPuzzle";
import { levelLabel } from "@/lib/games/play";
import { levelsOf } from "@/lib/games/records";
import { writeLastLevel } from "@/lib/storage";
import type { GameKey, GameLevel } from "@/types/games";

interface LevelControlProps<Key extends GameKey> {
  game: Key;
  /** The level being played; undefined until the first game is there. */
  current: GameLevel<Key> | undefined;
  /** Asks first, because another level ends the game. */
  inProgress: boolean;
  /** Starts a new game. */
  onChoose: (level: GameLevel<Key>) => void;
}

/**
 * The levels of a game in one bar above the board. Choosing another one starts
 * a new game, and is remembered for the next visit. The daily puzzle has one
 * level, so it shows nothing.
 */
export function LevelControl<Key extends GameKey>({
  game,
  current,
  inProgress,
  onChoose,
}: LevelControlProps<Key>) {
  const daily = useDailyPuzzle();
  const [asking, setAsking] = useState<GameLevel<Key> | null>(null);
  const keepPlaying = useCallback(() => setAsking(null), []);

  if (daily) {
    return null;
  }

  function choose(level: GameLevel<Key>) {
    setAsking(null);
    writeLastLevel(game, level);
    onChoose(level);
  }

  function press(level: GameLevel<Key>) {
    if (level === current) {
      return;
    }
    if (inProgress) {
      setAsking(level);
    } else {
      choose(level);
    }
  }

  return (
    <>
      <div
        role="group"
        aria-label="Level"
        className="grid auto-cols-fr grid-flow-col rounded-3xl border border-muted bg-chip p-1 sm:mx-auto"
      >
        {levelsOf(game).map((level) => {
          const label = levelLabel({ game, level });
          // "4 by 4 Easy" goes on two lines on phones, before its last word.
          const lastWord = label.lastIndexOf(" ") + 1;
          return (
            // The same check, border and two-tone ring as the answers on Pick.
            <div key={level} className="relative flex">
              <button
                type="button"
                aria-pressed={level === current}
                onClick={() => press(level)}
                className="min-h-11 w-full cursor-pointer rounded-full border-2 border-transparent px-1 text-center text-sm leading-tight font-medium text-ink transition-colors duration-150 focus-visible:ring-4 focus-visible:inset-ring-2 focus-visible:ring-focus focus-visible:inset-ring-surface focus-visible:outline-none focus-visible:ring-inset aria-pressed:border-ink aria-pressed:bg-primary aria-pressed:font-semibold aria-pressed:text-on-accent motion-reduce:transition-none sm:min-w-32 sm:px-4 sm:text-base"
              >
                {lastWord > 0 ? (
                  <>
                    <span className="block whitespace-nowrap sm:inline">
                      {label.slice(0, lastWord - 1)}
                    </span>{" "}
                  </>
                ) : null}
                {label.slice(lastWord)}
              </button>
              {level === current ? (
                <CheckIcon
                  data-check
                  strokeWidth={4}
                  className="pointer-events-none absolute -top-2 -right-1.5 h-5 w-5 rounded-full border-2 border-ink bg-surface p-0.5 text-ink"
                />
              ) : null}
            </div>
          );
        })}
      </div>
      <ConfirmDialog
        open={asking !== null}
        title="Start a new game?"
        description={
          asking === null
            ? ""
            : `Changing to ${levelLabel({ game, level: asking })} ends the game you are playing.`
        }
        confirmLabel="Start new game"
        cancelLabel="Keep playing"
        onConfirm={() => asking !== null && choose(asking)}
        onCancel={keepPlaying}
      />
    </>
  );
}
