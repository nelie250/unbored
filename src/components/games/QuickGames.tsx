import Link from "next/link";

import { GAMES, gameHref } from "@/lib/games/catalog";

/** All games in one row of small cards, for Home on a desktop. */
export function QuickGames() {
  return (
    <section aria-labelledby="quick-games" className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4">
        <h2
          id="quick-games"
          className="text-xl font-bold tracking-tight text-ink"
        >
          Quick games
        </h2>
        <Link
          href="/play"
          className="inline-flex min-h-11 items-center rounded-lg px-2 text-base font-semibold text-accent-ink underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none"
        >
          See all games
        </Link>
      </div>
      <ul role="list" className="grid grid-cols-6 gap-3 xl:gap-4">
        {GAMES.filter((game) => game.playable).map((game) => (
          <li key={game.id}>
            <Link
              href={gameHref(game)}
              data-tone={game.tone}
              className="tone-card flex h-full min-h-24 flex-col gap-1 rounded-2xl border-2 border-transparent bg-tone p-3 transition-transform duration-150 hover:-translate-y-1 hover:border-ink focus-visible:ring-2 focus-visible:inset-ring-2 focus-visible:ring-focus focus-visible:inset-ring-surface focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0 xl:p-4"
            >
              <span className="text-base leading-5 font-bold tracking-tight text-ink">
                {game.name}
              </span>
              <span className="text-sm whitespace-nowrap text-muted">
                {game.time}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
