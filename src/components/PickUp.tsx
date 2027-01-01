"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { CategoryArt } from "@/components/CategoryArt";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { CheckIcon, TrashIcon } from "@/components/Icons";
import { GamePreview } from "@/components/games/GamePreview";
import { sectionTitleClasses } from "@/components/ui";
import { activities } from "@/data/activities";
import { discardGame, useGamesInProgress } from "@/hooks/useGamesInProgress";
import { useHistory } from "@/hooks/useHistory";
import { useSavedActivities } from "@/hooks/useSavedActivities";
import { useToday } from "@/hooks/useToday";
import type { GameInProgress } from "@/lib/games/current-games";
import { gameByKey, gameHref } from "@/lib/games/catalog";
import { levelLabel } from "@/lib/games/play";
import { formatClock } from "@/lib/games/stopwatch";
import { CONTINUE_ID } from "@/lib/links";
import { savedIdsNewestFirst } from "@/lib/saved";
import { wholeMinutes } from "@/lib/timer";
import type { Activity, Category } from "@/types/activity";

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
  onDone: () => void;
  onRemove: () => void;
}

type Action = "done" | "remove";

interface ActionButtonProps {
  action: Action;
  label: string;
  title: string;
  onPress: () => void;
  children: ReactNode;
}

/** A small circle in a place to press that is 44px wide. */
function ActionButton({
  action,
  label,
  title,
  onPress,
  children,
}: ActionButtonProps) {
  return (
    <button
      type="button"
      data-action={action}
      aria-label={label}
      title={title}
      onClick={onPress}
      className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-edge bg-chip text-ink">
        {children}
      </span>
    </button>
  );
}

function PickUpCard({
  href,
  tone,
  picture,
  title,
  detail,
  progress,
  time,
  onDone,
  onRemove,
}: CardProps) {
  return (
    <li className="relative min-w-0 swipe:w-76 swipe:shrink-0 swipe:only:w-full">
      <Link
        href={href}
        className="flex h-full items-center gap-2.5 rounded-2xl border-[2.5px] border-outline bg-surface p-2 pr-24 shadow-card transition-transform duration-150 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:gap-3 sm:p-3 sm:pr-25"
      >
        <span
          aria-hidden="true"
          data-tone={tone}
          className="tone-card flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-outline bg-tone p-1 sm:h-14 sm:w-14"
        >
          {picture}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="font-display text-sm leading-4 font-extrabold tracking-tight text-ink sm:text-base sm:leading-5 swipe:line-clamp-2">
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
      </Link>
      {/* Beside the link, not in it, and on top of its card. */}
      <div className="absolute top-1/2 right-1.5 flex -translate-y-1/2 sm:right-2">
        <ActionButton
          action="done"
          label={`Mark ${title} done`}
          title="Mark done"
          onPress={onDone}
        >
          <CheckIcon strokeWidth={3} className="h-4 w-4" />
        </ActionButton>
        <ActionButton
          action="remove"
          label={`Remove ${title}`}
          title="Remove"
          onPress={onRemove}
        >
          <TrashIcon strokeWidth={2.2} className="h-4 w-4" />
        </ActionButton>
      </div>
    </li>
  );
}

const nameOf = (play: GameInProgress) =>
  play.daily ? "Today's puzzle" : gameByKey(play.game).name;

/** Games in progress and the activity saved last. Nothing without either. */
export function PickUp() {
  const games = useGamesInProgress();
  const today = useToday();
  const { addEntry } = useHistory();
  const { savedIds, removeSaved } = useSavedActivities();
  const saved = savedIdsNewestFirst(savedIds)
    .map((id) => activities.find((activity) => activity.id === id))
    .find((activity) => activity !== undefined);
  const shownGames = games.slice(0, saved ? MAX_CARDS - 1 : MAX_CARDS);

  const [removing, setRemoving] = useState<GameInProgress | null>(null);
  const [message, setMessage] = useState("");
  const keepGame = useCallback(() => setRemoving(null), [setRemoving]);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const nextFocus = useRef<{ action: Action; index: number } | null>(null);

  // The pressed button goes away with its card. The same one on the next card
  // gets the focus, or the page when there are none left.
  useEffect(() => {
    if (nextFocus.current === null) {
      return;
    }
    const { action, index } = nextFocus.current;
    nextFocus.current = null;
    const buttons = [
      ...(sectionRef.current?.querySelectorAll<HTMLElement>(
        `[data-action="${action}"]`,
      ) ?? []),
    ];
    const button = buttons[index] ?? buttons.at(-1);
    if (button) {
      button.focus();
    } else {
      statusRef.current?.closest("main")?.focus({ preventScroll: true });
    }
  });

  function leave(action: Action, index: number, name: string) {
    nextFocus.current = { action, index };
    setMessage(action === "done" ? `${name} marked done.` : `${name} removed.`);
  }

  function endGame(action: Action, play: GameInProgress) {
    if (today === null) {
      return;
    }
    leave(action, shownGames.indexOf(play), nameOf(play));
    if (action === "done") {
      // It was not played to its end, so there is no result to keep.
      addEntry({
        activityId: gameByKey(play.game).id,
        minutesSpent: wholeMinutes(play.elapsedMs),
        finishedEarly: true,
      });
    }
    discardGame(play, today);
  }

  function endSaved(action: Action, activity: Activity) {
    leave(action, shownGames.length, activity.title);
    if (action === "done") {
      // Nobody timed it, so this is how long it usually takes.
      addEntry({
        activityId: activity.id,
        minutesSpent: activity.minutes,
        finishedEarly: false,
      });
    }
    removeSaved(activity.id);
  }

  return (
    <>
      {/* It stays when the last card has gone. */}
      <p ref={statusRef} role="status" className="sr-only">
        {message}
      </p>
      {shownGames.length > 0 || saved ? (
        <section
          ref={sectionRef}
          id={CONTINUE_ID}
          aria-labelledby="pick-up"
          className="flex scroll-mt-6 flex-col gap-2 max-sm:order-1 sm:gap-3"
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
            {shownGames.map((play) => {
              const game = gameByKey(play.game);
              return (
                <PickUpCard
                  key={play.daily ? "daily" : play.game}
                  href={play.daily ? "/daily" : gameHref(game)}
                  tone={play.daily ? "move" : game.tone}
                  picture={
                    <GamePreview game={game.key} className="h-full w-full" />
                  }
                  title={nameOf(play)}
                  progress={play.progress}
                  time={formatClock(play.elapsedMs)}
                  detail={`${levelLabel(play)} · ${formatClock(play.elapsedMs)}`}
                  onDone={() => endGame("done", play)}
                  onRemove={() => setRemoving(play)}
                />
              );
            })}
            {saved ? (
              <PickUpCard
                key={saved.id}
                href="/saved"
                tone={saved.category}
                picture={
                  <CategoryArt
                    category={saved.category}
                    className="h-9 w-9 sm:h-10 sm:w-10"
                  />
                }
                title={saved.title}
                detail={`Saved · ${saved.minutes} min`}
                onDone={() => endSaved("done", saved)}
                onRemove={() => endSaved("remove", saved)}
              />
            ) : null}
          </ul>
        </section>
      ) : null}
      <ConfirmDialog
        open={removing !== null}
        title="Remove this game?"
        description={
          removing
            ? `This ends ${nameOf(removing)} where you left it. You can't go on with it afterwards.`
            : ""
        }
        confirmLabel="Yes, remove it"
        cancelLabel="Keep it"
        onConfirm={() => {
          if (removing !== null) {
            endGame("remove", removing);
            setRemoving(null);
          }
        }}
        onCancel={keepGame}
      />
    </>
  );
}
