"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { CategoryArt } from "@/components/CategoryArt";
import { ChevronDownIcon } from "@/components/Icons";
import { GamePreview } from "@/components/games/GamePreview";
import { sectionTitleClasses } from "@/components/ui";
import { activities } from "@/data/activities";
import { useGamesInProgress } from "@/hooks/useGamesInProgress";
import { useSavedActivities } from "@/hooks/useSavedActivities";
import type { GameInProgress } from "@/lib/games/current-games";
import { gameByKey, gameHref } from "@/lib/games/catalog";
import { levelLabel } from "@/lib/games/play";
import { formatClock } from "@/lib/games/stopwatch";
import { CONTINUE_ID } from "@/lib/links";
import { savedIdsNewestFirst } from "@/lib/saved";
import type { Category } from "@/types/activity";

/** One row on a desktop. */
const MAX_CARDS = 3;

interface CardProps {
  href: string;
  tone: Category;
  picture: ReactNode;
  title: string;
  /** Short, in capitals. */
  detail: string;
  /** How far it is, for games where that is clear. Phones show a bar. */
  progress?: GameInProgress["progress"];
  /** Played so far. */
  time?: string;
}

function PickUpCard({
  href,
  tone,
  picture,
  title,
  detail,
  progress,
  time,
}: CardProps) {
  return (
    <li className="min-w-0 swipe:w-62 swipe:shrink-0 swipe:only:w-full">
      <Link
        href={href}
        className="flex h-full items-center gap-3 rounded-2xl border-[2.5px] border-outline bg-surface p-2.5 shadow-card transition-transform duration-150 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-3"
      >
        <span
          aria-hidden="true"
          data-tone={tone}
          className="tone-card flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-outline bg-tone p-1 sm:h-14 sm:w-14"
        >
          {picture}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="font-display text-base leading-5 font-extrabold tracking-tight text-ink">
            {title}
          </span>
          {progress ? (
            <span className="my-0.5 h-2.5 overflow-hidden rounded-full border-2 border-edge bg-chip sm:hidden">
              <span
                className="block h-full border-r-2 border-edge bg-action"
                style={{ width: `${progress.percent}%` }}
              />
            </span>
          ) : null}
          <span className="font-mono text-xs font-bold text-muted uppercase">
            {progress ? (
              <>
                <span className="sm:hidden">
                  {progress.text} · {time}
                </span>
                <span className="max-sm:hidden">{detail}</span>
              </>
            ) : (
              detail
            )}
          </span>
        </span>
        <ChevronDownIcon
          strokeWidth={3}
          className="h-8 w-8 shrink-0 -rotate-90 rounded-full bg-paper-ink p-1.5 text-paper max-sm:hidden"
        />
      </Link>
    </li>
  );
}

/** Games in progress and the activity saved last. Nothing without either. */
export function PickUp() {
  const games = useGamesInProgress();
  const { savedIds } = useSavedActivities();
  const saved = savedIdsNewestFirst(savedIds)
    .map((id) => activities.find((activity) => activity.id === id))
    .find((activity) => activity !== undefined);

  if (games.length === 0 && !saved) {
    return null;
  }

  return (
    <section
      id={CONTINUE_ID}
      aria-labelledby="pick-up"
      className="flex scroll-mt-6 flex-col gap-2 sm:gap-3"
    >
      <h2
        id="pick-up"
        className={`${sectionTitleClasses} max-sm:text-lg max-sm:leading-6`}
      >
        Pick up where you left off
      </h2>
      <ul
        role="list"
        className="grid gap-3 sm:grid-cols-2 lg:gap-4 xl:grid-cols-3 swipe:-mx-4 swipe:-mt-1 swipe:-mb-2 swipe:flex swipe:[scrollbar-width:none] swipe:overflow-x-auto swipe:px-4 swipe:pt-1 swipe:pb-2"
      >
        {games.slice(0, saved ? MAX_CARDS - 1 : MAX_CARDS).map((play) => {
          const game = gameByKey(play.game);
          return (
            <PickUpCard
              key={play.daily ? "daily" : play.game}
              href={play.daily ? "/daily" : gameHref(game)}
              tone={play.daily ? "move" : game.tone}
              picture={
                <GamePreview game={game.key} className="h-full w-full" />
              }
              title={play.daily ? "Today's puzzle" : game.name}
              progress={play.progress}
              time={formatClock(play.elapsedMs)}
              detail={`${levelLabel(play)} · ${formatClock(play.elapsedMs)}`}
            />
          );
        })}
        {saved ? (
          <PickUpCard
            href="/saved"
            tone={saved.category}
            picture={
              <CategoryArt category={saved.category} className="h-10 w-10" />
            }
            title={saved.title}
            detail={`Saved · ${saved.minutes} min`}
          />
        ) : null}
      </ul>
    </section>
  );
}
