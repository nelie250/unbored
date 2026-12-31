import { useCallback, useState } from "react";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Segment, segmentBarClasses } from "@/components/games/Segment";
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
        className={`${segmentBarClasses} p-0.5 sm:mx-auto sm:p-1 short:p-0`}
      >
        {levelsOf(game).map((level) => {
          const label = levelLabel({ game, level });
          // "4 by 4 Easy" is "4×4 Easy" on phones, to stay on one line.
          const lastWord = label.lastIndexOf(" ") + 1;
          return (
            <Segment
              key={level}
              pressed={level === current}
              onPress={() => press(level)}
            >
              {lastWord > 0 ? (
                <>
                  <span aria-hidden="true" className="sm:hidden">
                    {label.slice(0, lastWord - 1).replace(" by ", "×")}
                  </span>
                  <span className="whitespace-nowrap max-sm:sr-only">
                    {label.slice(0, lastWord - 1)}
                  </span>{" "}
                </>
              ) : null}
              {label.slice(lastWord)}
            </Segment>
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
