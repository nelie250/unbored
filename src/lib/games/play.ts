import { gameByKey } from "@/lib/games/catalog";
import { LIGHTS_LAYOUTS } from "@/lib/games/lights";
import { MEMORY_LAYOUTS } from "@/lib/games/memory";
import { PIXEL_LEVEL_INFO } from "@/lib/games/pixel-picture";
import { formatHints, formatMoves, formatWords } from "@/lib/games/records";
import { SUDOKU_LEVEL_INFO } from "@/lib/games/sudoku";
import { TILE_SLIDE_LAYOUTS } from "@/lib/games/tile-slide";
import { WORD_LEVEL_INFO } from "@/lib/games/word-scramble";
import { together } from "@/lib/text";
import type { GameKey, GameLevel, GamePlay, GameResult } from "@/types/games";

type LevelLabels = Partial<Record<GameLevel<GameKey>, { label: string }>>;

const LEVEL_LABELS: Record<GameKey, LevelLabels> = {
  memory: MEMORY_LAYOUTS,
  tileSlide: TILE_SLIDE_LAYOUTS,
  wordScramble: WORD_LEVEL_INFO,
  miniSudoku: SUDOKU_LEVEL_INFO,
  goodnightWindows: LIGHTS_LAYOUTS,
  pixelPicture: PIXEL_LEVEL_INFO,
};

/** "Hard" or "6 by 6 Hard" */
export function levelLabel({
  game,
  level,
}: Pick<GamePlay, "game" | "level">): string {
  return LEVEL_LABELS[game][level]?.label ?? level;
}

/** "18 moves", "8 of 10 words", "no hints", "on par" or "2 over par, 1 hint" */
export function formatScore(result: GameResult): string {
  if ("solved" in result) {
    return formatWords(result.solved);
  }
  if ("par" in result) {
    const over = result.moves - result.par;
    const score =
      over === 0 ? together("on", "par") : together(over, "over", "par");
    return result.hints === 0
      ? score
      : `${score}, ${formatHints(result.hints)}`;
  }
  return "moves" in result
    ? formatMoves(result.moves)
    : formatHints(result.hints);
}

/** "Goodnight Windows · Hard · 2 over par" */
export function formatPlay(play: GamePlay): string {
  return [
    gameByKey(play.game).name,
    levelLabel(play),
    formatScore(play.result),
  ].join(" · ");
}
