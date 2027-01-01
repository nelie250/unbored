"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { ChoiceChip } from "@/components/ChoiceChip";
import { Highlight } from "@/components/Highlight";
import { CheckIcon, HeartIcon } from "@/components/Icons";
import { DailyFeature } from "@/components/daily/DailyFeature";
import { GamePreview } from "@/components/games/GamePreview";
import {
  pageTitleClasses,
  mainProps,
  panelClasses,
  wideContainerClasses,
} from "@/components/ui";
import { useFavouriteGames } from "@/hooks/useFavouriteGames";
import { useGameRecords } from "@/hooks/useGameRecords";
import { useToday } from "@/hooks/useToday";
import { dailyPuzzleFor } from "@/lib/daily";
import { bestBadge, type BestBadge } from "@/lib/games/best";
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
  const { records } = useGameRecords();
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
      <header className="flex flex-col gap-1 sm:gap-3">
        <p className="font-mono text-xs font-bold tracking-wider text-muted uppercase sm:hidden">
          The arcade · No ads
        </p>
        <h1
          className={`${pageTitleClasses} max-sm:text-3xl tall:text-[2.125rem]`}
        >
          Pick a game, <Highlight tone="relax">any game.</Highlight>
        </h1>
        {/* On a phone the games need the room. */}
        <p className="hidden text-base text-muted sm:block">
          Small games for a short break.
        </p>
      </header>

      {/* No empty places: today's puzzle takes a whole row, and the 6 games
          fill the rows below it in 2 and in 3 columns. */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-5 lg:grid-cols-3 lg:gap-6">
        <DailyFeature layout="hub" />
        {/* On touch phones the chips are one row to swipe, so that the games
            keep their room. The space around them is for the check, the shadow
            and the focus ring, which the row would cut off. */}
        <fieldset ref={filtersRef} className="col-span-full min-w-0 sm:pt-1">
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
            className={`${panelClasses} col-span-full p-5 text-base leading-relaxed text-muted sm:p-6`}
          >
            No favourites yet. Press the heart on a game to add it.
          </p>
        ) : null}
        <ul role="list" className="contents">
          {shown.map((game, index) => (
            <li key={game.id} className="max-lg:last:odd:col-span-2">
              <GameBox
                game={game}
                best={bestBadge(records, game.key)}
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
  best: BestBadge | null;
  isToday: boolean;
  isFavourite: boolean;
  onToggleFavourite: () => void;
  tilt: string;
}

/** A game as a box with its picture on top. */
function GameBox({
  game,
  best,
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
      <div className="flex h-full flex-col overflow-hidden rounded-[20px] border-[2.5px] border-outline bg-surface shadow-card transition-transform duration-150 group-hover:-translate-y-0.5 group-active:translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-active:translate-y-0">
        <div
          data-tone={game.tone}
          className="tone-card flex h-12 shrink-0 items-center justify-center border-b-[2.5px] border-outline bg-tone sm:h-22 lg:h-35 tall:h-16"
        >
          <GamePreview
            game={game.key}
            className="h-11 w-11 sm:h-18 sm:w-18 lg:h-28 lg:w-28 tall:h-14 tall:w-14"
          />
        </div>
        <GameText game={game} best={best} />
      </div>
      <p
        id={`badge-${game.id}`}
        className="absolute top-1.5 left-2 flex gap-1.5 sm:top-3 sm:right-3 sm:left-auto"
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
        className="absolute top-0.5 right-0.5 flex h-11 w-11 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none max-sm:focus-visible:ring-tone-ink max-sm:focus-visible:ring-offset-2 max-sm:focus-visible:ring-offset-art-paper sm:top-24 sm:right-2.5 lg:top-38"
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
      className={`rounded-md border-2 px-1 font-mono text-badge font-bold tracking-wider uppercase sm:px-1.5 ${className}`}
    >
      {children}
    </span>
  );
}

interface GameTextProps {
  game: GameInfo;
  /** On phones it takes the place of the minutes, which have no room beside it. */
  best?: BestBadge | null;
}

function GameText({ game, best = null }: GameTextProps) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 px-2.5 py-1.5 sm:gap-1.5 sm:p-4 lg:p-5 tall:py-2.5">
      <h2 className="text-sm leading-5 font-extrabold tracking-tight text-ink sm:pr-10 sm:text-section sm:leading-6">
        {game.name}
      </h2>
      <div id={`about-${game.id}`} className="flex flex-col gap-0.5 sm:gap-1.5">
        <p className="hidden text-base text-muted sm:block">
          {game.description}
        </p>
        <p className="flex flex-wrap gap-x-1.5 gap-y-1.5 font-mono text-xs font-bold text-muted uppercase">
          <span className={`whitespace-nowrap ${best ? "max-sm:sr-only" : ""}`}>
            {formatMinutes(game.minutes)}
          </span>
          <span aria-hidden="true" className="max-sm:hidden">
            ·
          </span>
          <span className="max-sm:hidden">
            {formatDifficulty(game.difficulty)}
          </span>
          {best ? (
            <span className="flex sm:basis-full">
              <span className="flex items-center gap-1 rounded-md bg-action px-1 text-badge tracking-tight text-on-action sm:border-2 sm:border-outline sm:px-1.5 sm:text-xs">
                <CheckIcon strokeWidth={3.5} className="h-3 w-3 shrink-0" />
                <span aria-hidden="true">{best.text}</span>
                <span className="sr-only">{best.description}</span>
              </span>
            </span>
          ) : null}
        </p>
      </div>
    </div>
  );
}
