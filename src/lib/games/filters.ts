import type { GameInfo } from "@/lib/games/catalog";

/** The answers above the games on the hub, in their order. */
export const GAME_FILTERS = [
  { id: "all", label: "All games" },
  { id: "relaxing", label: "Relaxing" },
  { id: "brain-teaser", label: "Brain teasers" },
  { id: "words", label: "Words" },
  { id: "quick", label: "Under 5 min" },
  { id: "favourites", label: "Favourites" },
] as const;

export type GameFilter = (typeof GAME_FILTERS)[number]["id"];

const QUICK_MINUTES = 5;

/**
 * The games to show, in the order of the catalog. Favourites that are not in
 * the catalog are ignored: they can come from a newer version of the app.
 */
export function filterGames(
  games: readonly GameInfo[],
  filter: GameFilter,
  favouriteIds: readonly string[],
): GameInfo[] {
  return games.filter((game) => {
    switch (filter) {
      case "all":
        return true;
      case "quick":
        // By its longest usual time, so that it fits in a short break.
        return game.minutes[1] <= QUICK_MINUTES;
      case "favourites":
        return favouriteIds.includes(game.id);
      default:
        return game.kinds.includes(filter);
    }
  });
}
