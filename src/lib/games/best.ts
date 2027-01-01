import { levelLabel } from "@/lib/games/play";
import { formatMoves, formatResult, levelsOf } from "@/lib/games/records";
import { formatClock } from "@/lib/games/stopwatch";
import { WORDS_PER_ROUND } from "@/lib/games/word-scramble";
import { together } from "@/lib/text";
import type {
  GameKey,
  GameLevel,
  GameRecords,
  GameResult,
} from "@/types/games";

/**
 * What decides the best of this game, in a few characters: "18 moves",
 * "8/10 words", "on par", "+1 over par", or the time, "1:42".
 */
function shortBest(result: GameResult): string {
  if ("solved" in result) {
    return together(`${result.solved}/${WORDS_PER_ROUND}`, "words");
  }
  if ("par" in result) {
    const over = result.moves - result.par;
    return over === 0
      ? together("on", "par")
      : together(`+${over}`, "over", "par");
  }
  return "moves" in result
    ? formatMoves(result.moves)
    : formatClock(result.timeMs);
}

export interface BestBadge {
  /** "Best 1:42" */
  text: string;
  /** "Best on Hard: 1:42 with no hints", for screen readers. */
  description: string;
}

/** The best at the hardest level that was finished, or null without one. */
export function bestBadge<Key extends GameKey>(
  records: GameRecords,
  game: Key,
): BestBadge | null {
  const bests: Partial<Record<GameLevel<Key>, GameResult>> = records[game];
  for (const level of [...levelsOf(game)].reverse()) {
    const result = bests[level];
    if (result) {
      return {
        // On a very narrow screen the line may end after "Best".
        text: `Best ${shortBest(result)}`,
        description: `Best on ${levelLabel({ game, level })}: ${formatResult(result)}`,
      };
    }
  }
  return null;
}
