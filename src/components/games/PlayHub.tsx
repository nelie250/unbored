import Link from "next/link";

import { ChevronDownIcon } from "@/components/Icons";
import { DailyFeature } from "@/components/daily/DailyFeature";
import { GamePreview } from "@/components/games/GamePreview";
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
        <p className="text-base text-muted">Small games for a short break.</p>
      </header>

      {/* No empty places: today's puzzle takes a whole row, and the 6 games
          fill the rows below it in 2 and in 3 columns. */}
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 lg:grid-rows-[auto_auto_1fr_1fr]">
        <DailyFeature layout="hub" />
        <h2 className="hidden pt-2 text-xl font-bold tracking-tight text-ink lg:col-span-3 lg:block">
          All games
        </h2>
        <ul role="list" className="contents">
          {GAMES.map((game) => (
            <li
              key={game.id}
              className="group relative sm:max-lg:last:odd:col-span-2"
            >
              {game.playable ? (
                <>
                  <div
                    data-tone={game.tone}
                    className="tone-card tone-below-lg flex h-full items-center gap-3 rounded-3xl border-2 border-transparent bg-tone p-3 shadow-card transition-transform duration-150 group-hover:-translate-y-1 group-hover:border-ink group-active:scale-98 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-active:scale-100 sm:flex-col sm:items-start sm:p-4 sm:max-lg:group-last:group-odd:flex-row sm:max-lg:group-last:group-odd:items-center lg:gap-0 lg:overflow-hidden lg:border-line lg:bg-surface lg:p-0 lg:group-hover:border-ink"
                  >
                    {/* On a desktop only this part of the card is coloured. */}
                    <div
                      data-tone={game.tone}
                      className="tone-card contents lg:flex lg:w-full lg:justify-center lg:bg-tone lg:py-4"
                    >
                      <GamePreview
                        game={game.key}
                        className="h-16 w-16 shrink-0 sm:h-24 sm:w-24"
                      />
                    </div>
                    <GameText game={game} />
                    <ChevronDownIcon className="h-5 w-5 shrink-0 -rotate-90 text-ink sm:absolute sm:top-4 sm:right-4 lg:hidden" />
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
      </div>
    </main>
  );
}

function GameText({ game }: { game: GameInfo }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1 sm:justify-end lg:justify-start lg:p-5">
      <h2 className="text-lg leading-6 font-bold tracking-tight text-ink">
        {game.name}
      </h2>
      <div
        id={`about-${game.id}`}
        className="flex flex-col gap-1 text-sm lg:text-base"
      >
        <p className="text-muted">{game.description}</p>
        <p className="flex flex-wrap items-center gap-x-2 font-medium text-ink">
          <span className="inline-flex items-center gap-1">
            <span className="whitespace-nowrap">{game.time}</span>
          </span>
          <span>{formatDifficulty(game.difficulty)}</span>
        </p>
      </div>
    </div>
  );
}
