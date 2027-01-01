import type { CSSProperties } from "react";

import { CategoryArt } from "@/components/CategoryArt";
import { activities } from "@/data/activities";
import { CATEGORY_LABELS } from "@/lib/categories";
import type { Activity } from "@/types/activity";

interface DeckCard {
  id: Activity["id"];
  className: string;
  titleClassName?: string;
  /** Where the card starts before the pile fans out. */
  fanFrom: string;
}

/**
 * The card in the middle lies on top of the others. Their words stay in the part
 * that it does not cover.
 */
const DECK: DeckCard[] = [
  {
    id: "take-five-slow-breaths",
    className:
      "w-19 translate-y-1 -rotate-5 pr-7 sm:translate-y-3 sm:-rotate-12 sm:pr-10",
    fanFrom: "90%",
  },
  {
    id: "sketch-object-closest",
    className: "z-10 -mx-5 w-18",
    fanFrom: "0%",
  },
  {
    id: "walk-down-a-new-street",
    className:
      "w-19 translate-y-1 rotate-5 pl-6 sm:translate-y-3 sm:rotate-11 sm:pl-15",
    // Lower down, the tilt brings the words closer to the card in the middle.
    titleClassName: "max-sm:-mr-1 max-sm:pl-1.5",
    fanFrom: "-90%",
  },
];

const CARDS = DECK.flatMap(({ id, ...card }) => {
  const activity = activities.find((item) => item.id === id);
  return activity ? [{ activity, ...card }] : [];
});

interface ActivityDeckProps {
  /** Shows the card that was pressed. The deck goes away. */
  onOpen: (activity: Activity) => void;
}

/** Three activities to open, on Home until the first one is shown. */
export function ActivityDeck({ onOpen }: ActivityDeckProps) {
  return (
    <div className="flex justify-center max-[22rem]:scale-85 sm:py-8">
      {CARDS.map(({ activity, className, titleClassName = "", fanFrom }) => (
        <button
          key={activity.id}
          type="button"
          aria-label={`Open: ${activity.title}`}
          onClick={() => onOpen(activity)}
          data-tone={activity.category}
          // Two bands, because the ring lies on the panel and on other cards.
          className={`deck-card tone-card flex h-32 shrink-0 cursor-pointer flex-col justify-between rounded-2xl border-[2.5px] border-outline bg-tone px-1 py-1.5 text-left shadow-hard-sm transition-transform duration-200 hover:-translate-y-2 focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-art-paper focus-visible:outline-none motion-reduce:transition-none sm:-mx-3.5 sm:h-60 sm:w-36 sm:rounded-[20px] sm:p-3 sm:shadow-card tall:h-36 ${className}`}
          style={{ "--fan-from": fanFrom } as CSSProperties}
        >
          <span className="font-mono text-badge leading-3 font-bold tracking-tighter text-muted uppercase sm:text-xs sm:leading-4 sm:tracking-normal">
            {CATEGORY_LABELS[activity.category]}
            <span className="block">{activity.minutes} min</span>
          </span>
          <CategoryArt
            category={activity.category}
            className="h-6 w-6 sm:h-14 sm:w-14 tall:h-8 tall:w-8"
          />
          <span
            className={`font-display text-xs leading-3.25 font-extrabold tracking-tighter text-ink sm:text-lg sm:leading-5 sm:tracking-tight ${titleClassName}`}
          >
            {activity.title}
          </span>
        </button>
      ))}
    </div>
  );
}
