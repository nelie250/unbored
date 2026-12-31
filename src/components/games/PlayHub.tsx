"use client";

import Link from "next/link";

import { Highlight } from "@/components/Highlight";
import { DailyFeature } from "@/components/daily/DailyFeature";
import { GamePreview } from "@/components/games/GamePreview";
import {
  pageTitleClasses,
  mainProps,
  sectionTitleClasses,
  wideContainerClasses,
} from "@/components/ui";
import { useToday } from "@/hooks/useToday";
import { dailyPuzzleFor } from "@/lib/daily";
import {
  GAMES,
  formatDifficulty,
  gameHref,
  type GameInfo,
} from "@/lib/games/catalog";

/** From `sm` up the boxes do not stand quite straight. */
const TILTS = ["sm:-rotate-1", "", "sm:rotate-1", "sm:rotate-1", "", ""];

export function PlayHub() {
  // Null until the device has told us its date.
  const today = useToday();
  const todaysGame = today === null ? null : dailyPuzzleFor(today).game;

  return (
    <main {...mainProps} className={wideContainerClasses}>
      <header className="flex flex-col gap-3">
        <h1 className={pageTitleClasses}>
          Pick a game, <Highlight tone="relax">any game.</Highlight>
        </h1>
        {/* On a phone the games need the room. */}
        <p className="hidden text-base text-muted sm:block">
          Small games for a short break.
        </p>
      </header>

      {/* No empty places: today's puzzle takes a whole row, and the 6 games
          fill the rows below it in 2 and in 3 columns. */}
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6">
        <DailyFeature layout="hub" />
        <h2
          className={`${sectionTitleClasses} hidden pt-2 lg:col-span-3 lg:block`}
        >
          All games
        </h2>
        <ul role="list" className="contents">
          {GAMES.map((game, index) => (
            <li key={game.id} className="sm:max-lg:last:odd:col-span-2">
              <GameBox
                game={game}
                isToday={game.key === todaysGame}
                tilt={TILTS[index % TILTS.length]}
              />
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}

interface GameBoxProps {
  game: GameInfo;
  isToday: boolean;
  tilt: string;
}

/** A game as a box with its picture on top; on phones it is a row. */
function GameBox({ game, isToday, tilt }: GameBoxProps) {
  if (!game.playable) {
    return (
      <div className="flex h-full items-center gap-3 rounded-[20px] border-[2.5px] border-outline bg-chip p-3">
        <GameText game={game} />
        <span className="text-sm font-semibold text-ink">Coming soon</span>
      </div>
    );
  }
  return (
    <div className={`group relative h-full ${tilt}`}>
      <div className="flex h-full items-center gap-3 rounded-[20px] border-[2.5px] border-outline bg-surface p-2.5 shadow-card transition-transform duration-150 group-hover:-translate-y-0.5 group-active:translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-active:translate-y-0 sm:flex-col sm:items-stretch sm:gap-0 sm:overflow-hidden sm:p-0">
        <div
          data-tone={game.tone}
          className="tone-card flex shrink-0 items-center justify-center rounded-[10px] border-2 border-outline bg-tone p-1 sm:h-30 sm:rounded-none sm:border-0 sm:border-b-[2.5px] lg:h-35"
        >
          <GamePreview
            game={game.key}
            className="h-14 w-14 sm:h-24 sm:w-24 lg:h-28 lg:w-28"
          />
        </div>
        <GameText game={game} />
      </div>
      <p
        id={`badge-${game.id}`}
        className="absolute -top-2.5 right-4 flex gap-1.5 sm:top-3 sm:right-3"
      >
        {game.isNew ? (
          <Badge className="border-tone-ink bg-tone-ink text-art-paper">
            New
          </Badge>
        ) : null}
        {isToday ? (
          <Badge tone="move" className="border-tone-ink bg-tone text-tone-ink">
            Today
          </Badge>
        ) : null}
      </p>
      {/* Covers the box, so all of it can be pressed, while the link's name
          stays short. */}
      <Link
        href={gameHref(game)}
        aria-label={`Play ${game.name}`}
        aria-describedby={`badge-${game.id} about-${game.id}`}
        className="absolute inset-0 rounded-[20px] focus-visible:ring-3 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none"
      />
    </div>
  );
}

function Badge({
  tone,
  className,
  children,
}: {
  tone?: GameInfo["tone"];
  className: string;
  children: string;
}) {
  return (
    <span
      data-tone={tone}
      className={`rounded-md border-2 px-1.5 font-mono text-badge font-bold tracking-wider uppercase ${className}`}
    >
      {children}
    </span>
  );
}

function GameText({ game }: { game: GameInfo }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:gap-1.5 sm:p-4 lg:p-5">
      <h2 className="text-lg leading-6 font-extrabold tracking-tight text-ink sm:text-section">
        {game.name}
      </h2>
      <div id={`about-${game.id}`} className="flex flex-col gap-0.5 sm:gap-1.5">
        <p className="text-sm text-muted sm:text-base">{game.description}</p>
        <p className="flex flex-wrap gap-x-1.5 font-mono text-xs font-bold text-muted uppercase">
          <span className="whitespace-nowrap">{game.time}</span>
          <span aria-hidden="true">·</span>
          <span>{formatDifficulty(game.difficulty)}</span>
        </p>
      </div>
    </div>
  );
}
