import Link from "next/link";

import { CategoryArt } from "@/components/CategoryArt";
import { ClockIcon } from "@/components/Icons";
import { DailyCard } from "@/components/daily/DailyCard";
import {
  containerClasses,
  mainProps,
  pageTitleClasses,
  solidButtonClasses,
} from "@/components/ui";
import { GAMES, formatDifficulty, gameHref } from "@/lib/games/catalog";

export function PlayHub() {
  return (
    <main {...mainProps} className={`${containerClasses} gap-8`}>
      <header className="flex flex-col gap-4">
        <h1 className={pageTitleClasses}>Play</h1>
        <p className="text-base leading-relaxed text-muted">
          Small games for a short break. No ads, no scores to chase but your
          own.
        </p>
      </header>

      <DailyCard />

      <ul role="list" className="flex flex-col gap-4">
        {GAMES.map((game) => (
          <li
            key={game.id}
            data-tone={game.tone}
            className={
              game.playable
                ? "tone-card flex flex-col gap-4 rounded-3xl bg-tone p-6 shadow-card"
                : "flex flex-col gap-4 rounded-3xl border border-line bg-chip p-6"
            }
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-2">
                <h2 className="text-2xl font-bold tracking-tight text-ink">
                  {game.name}
                </h2>
                <p className="text-base leading-relaxed text-muted">
                  {game.description}
                </p>
              </div>
              {game.playable ? (
                <CategoryArt
                  category={game.tone}
                  className="h-14 w-14 shrink-0"
                />
              ) : null}
            </div>
            <div className="flex min-h-12 flex-wrap items-center justify-between gap-4">
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                <span className="inline-flex items-center gap-2">
                  <ClockIcon className="h-4 w-4" />
                  {game.time}
                </span>
                <span>{formatDifficulty(game.difficulty)}</span>
              </p>
              {game.playable ? (
                <Link
                  href={gameHref(game)}
                  aria-label={`Play ${game.name}`}
                  className={solidButtonClasses}
                >
                  Play
                </Link>
              ) : (
                <span className="text-base font-semibold text-ink">
                  Coming soon
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
