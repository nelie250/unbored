"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { ChoiceChip } from "@/components/ChoiceChip";
import { Highlight } from "@/components/Highlight";
import { HeartIcon } from "@/components/Icons";
import { DailyFeature } from "@/components/daily/DailyFeature";
import { GamePreview } from "@/components/games/GamePreview";
import {
  pageTitleClasses,
  mainProps,
  panelClasses,
  wideContainerClasses,
} from "@/components/ui";
import { useFavouriteGames } from "@/hooks/useFavouriteGames";
import { useToday } from "@/hooks/useToday";
import { dailyPuzzleFor } from "@/lib/daily";
import {
  GAMES,
  formatDifficulty,
  formatMinutes,
  gameHref,
  type GameInfo,
} from "@/lib/games/catalog";
import {
  GAME_FILTERS,
  filterGames,
  type GameFilter,
} from "@/lib/games/filters";
import { together } from "@/lib/text";

/** From `sm` up the boxes do not stand quite straight. */
const TILTS = ["sm:-rotate-1", "", "sm:rotate-1", "sm:rotate-1", "", ""];

const heartId = (game: GameInfo) => `favourite-${game.id}`;

export function PlayHub() {
  const [filter, setFilter] = useState<GameFilter>("all");
  const filtersRef = useRef<HTMLFieldSetElement>(null);
  const { favouriteIds, toggleFavourite } = useFavouriteGames();
  const shown = filterGames(GAMES, filter, favouriteIds);
  // Null until the device has told us its date.
  const today = useToday();
  const todaysGame = today === null ? null : dailyPuzzleFor(today).game;

  function toggle(game: GameInfo) {
    if (filter === "favourites") {
      // Its box goes away, so the focus moves to the next one or the filters.
      const index = shown.indexOf(game);
      const near = shown[index + 1] ?? shown[index - 1];
      const target = near
        ? document.getElementById(heartId(near))
        : filtersRef.current?.querySelector<HTMLElement>("input:checked");
      target?.focus();
    }
    toggleFavourite(game.id);
  }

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
        {/* On touch phones the chips are one row to swipe, so that the games
            keep their room. The space around them is for the check, the shadow
            and the focus ring, which the row would cut off. */}
        <fieldset ref={filtersRef} className="min-w-0 sm:col-span-full sm:pt-1">
          <legend className="sr-only">Show</legend>
          <div className="flex flex-wrap gap-x-2 gap-y-2.5 swipe:-mx-4 swipe:-my-2.5 swipe:[scrollbar-width:none] swipe:flex-nowrap swipe:overflow-x-auto swipe:px-4 swipe:py-2.5">
            {GAME_FILTERS.map(({ id, label }) => (
              <ChoiceChip
                key={id}
                name="game-filter"
                value={id}
                label={label}
                checked={id === filter}
                onSelect={() => setFilter(id)}
              />
            ))}
          </div>
        </fieldset>
        <p role="status" className="sr-only">
          {shown.length === 0
            ? "No games"
            : together(shown.length, shown.length === 1 ? "game" : "games")}
        </p>
        {shown.length === 0 ? (
          <p
            className={`${panelClasses} p-5 text-base leading-relaxed text-muted sm:col-span-full sm:p-6`}
          >
            No favourites yet. Press the heart on a game to add it.
          </p>
        ) : null}
        <ul role="list" className="contents">
          {shown.map((game, index) => (
            <li key={game.id} className="sm:max-lg:last:odd:col-span-2">
              <GameBox
                game={game}
                isToday={game.key === todaysGame}
                isFavourite={favouriteIds.includes(game.id)}
                onToggleFavourite={() => toggle(game)}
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
  isFavourite: boolean;
  onToggleFavourite: () => void;
  tilt: string;
}

/** A game as a box with its picture on top; on phones it is a row. */
function GameBox({
  game,
  isToday,
  isFavourite,
  onToggleFavourite,
  tilt,
}: GameBoxProps) {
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
      <div className="flex h-full items-center gap-3 rounded-[20px] border-[2.5px] border-outline bg-surface p-2 shadow-card transition-transform duration-150 group-hover:-translate-y-0.5 group-active:translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-active:translate-y-0 sm:flex-col sm:items-stretch sm:gap-0 sm:overflow-hidden sm:p-0">
        <div
          data-tone={game.tone}
          className="tone-card flex shrink-0 items-center justify-center rounded-[10px] border-2 border-outline bg-tone p-1 sm:h-22 sm:rounded-none sm:border-0 sm:border-b-[2.5px] lg:h-35"
        >
          <GamePreview
            game={game.key}
            className="h-14 w-14 sm:h-18 sm:w-18 lg:h-28 lg:w-28"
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
      {/* After the link, so that it is on top of it. */}
      <button
        type="button"
        id={heartId(game)}
        aria-label={`Favourite ${game.name}`}
        aria-pressed={isFavourite}
        title="Favourite"
        onClick={onToggleFavourite}
        className="absolute top-1/2 right-1 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none sm:top-24 sm:right-2.5 sm:translate-y-0 lg:top-38"
      >
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-full border-2 ${isFavourite ? "border-outline bg-primary text-on-accent" : "border-edge bg-surface text-ink"}`}
        >
          <HeartIcon
            strokeWidth={2.2}
            fill={isFavourite ? "currentColor" : "none"}
            className="h-4.5 w-4.5"
          />
        </span>
      </button>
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
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 pr-9 sm:gap-1.5 sm:p-4 lg:p-5">
      <h2 className="text-lg leading-6 font-extrabold tracking-tight text-ink sm:pr-10 sm:text-section">
        {game.name}
      </h2>
      <div id={`about-${game.id}`} className="flex flex-col gap-0.5 sm:gap-1.5">
        <p className="text-sm text-muted sm:text-base">{game.description}</p>
        <p className="flex flex-wrap gap-x-1.5 font-mono text-xs font-bold text-muted uppercase">
          <span className="whitespace-nowrap">
            {formatMinutes(game.minutes)}
          </span>
          <span aria-hidden="true">·</span>
          <span>{formatDifficulty(game.difficulty)}</span>
        </p>
      </div>
    </div>
  );
}
