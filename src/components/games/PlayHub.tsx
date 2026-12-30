import Link from "next/link";

import { CategoryArt } from "@/components/CategoryArt";
import { ChevronDownIcon, ClockIcon } from "@/components/Icons";
import { DailyCard } from "@/components/daily/DailyCard";
import {
  mainProps,
  pageTitleClasses,
  wideContainerClasses,
} from "@/components/ui";
import {
  GAMES,
  formatDifficulty,
  gameHref,
  type GameInfo,
} from "@/lib/games/catalog";

export function PlayHub() {
  return (
    <main {...mainProps} className={wideContainerClasses}>
      <header className="flex flex-col gap-1 sm:gap-3">
        <h1 className={pageTitleClasses}>Play</h1>
        <p className="text-base text-muted">
          Small games for a short break. No ads, no scores to chase but your
          own.
        </p>
      </header>

      <DailyCard />

      <ul
        role="list"
        className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3"
      >
        {GAMES.map((game) => (
          <li key={game.id} className="group relative">
            {game.playable ? (
              <>
                <div
                  data-tone={game.tone}
                  className="tone-card flex h-full items-center gap-3 rounded-3xl border-2 border-transparent bg-tone p-3 shadow-card transition-transform duration-150 group-hover:-translate-y-1 group-hover:border-ink group-active:scale-98 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-active:scale-100"
                >
                  <CategoryArt
                    category={game.tone}
                    className="h-12 w-12 shrink-0"
                  />
                  <GameText game={game} />
                  <ChevronDownIcon className="h-5 w-5 shrink-0 -rotate-90 text-ink" />
                </div>
                {/* Covers the card, so all of it can be pressed, while the
                    link's name stays short. */}
                <Link
                  href={gameHref(game)}
                  aria-label={`Play ${game.name}`}
                  aria-describedby={`about-${game.id}`}
                  className="absolute inset-0 rounded-3xl focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none"
                />
              </>
            ) : (
              <div className="flex h-full items-center gap-3 rounded-3xl border border-line bg-chip p-3">
                <GameText game={game} />
                <span className="text-sm font-semibold text-ink">
                  Coming soon
                </span>
              </div>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}

function GameText({ game }: { game: GameInfo }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <h2 className="text-lg leading-6 font-bold tracking-tight text-ink">
        {game.name}
      </h2>
      <div id={`about-${game.id}`} className="flex flex-col gap-1 text-sm">
        <p className="text-muted">{game.description}</p>
        <p className="flex flex-wrap items-center gap-x-2 font-medium text-ink">
          <span className="inline-flex items-center gap-1">
            <ClockIcon className="h-4 w-4" />
            <span>{game.time}</span>
          </span>
          <span>{formatDifficulty(game.difficulty)}</span>
        </p>
      </div>
    </div>
  );
}
