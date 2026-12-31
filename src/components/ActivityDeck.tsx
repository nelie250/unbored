import type { CSSProperties } from "react";

import { CategoryArt } from "@/components/CategoryArt";
import { CATEGORY_LABELS } from "@/lib/categories";
import type { Category } from "@/types/activity";

interface DeckCard {
  category: Category;
  title: string;
  minutes: number;
  className: string;
  /** Where the card starts before the pile fans out. */
  fanFrom: string;
}

const DECK: DeckCard[] = [
  {
    category: "relax",
    title: "Take five slow breaths",
    minutes: 5,
    className: "translate-y-4 -rotate-6",
    fanFrom: "90%",
  },
  {
    category: "create",
    title: "Sketch the object closest to you",
    minutes: 15,
    className: "z-10",
    fanFrom: "0%",
  },
  {
    category: "explore",
    title: "Walk down a new street",
    minutes: 30,
    className: "translate-y-4 rotate-6 pl-4 sm:pl-8",
    fanFrom: "-90%",
  },
];

/**
 * Decorative deck shown on Home until the first activity is drawn: a pile of
 * cards, or three side by side on a desktop.
 */
export function ActivityDeck() {
  return (
    <div
      aria-hidden="true"
      className="flex justify-center py-6 lg:flex-1 lg:gap-3 lg:py-0 xl:gap-4"
    >
      {DECK.map((card) => (
        <div
          key={card.category}
          data-tone={card.category}
          className={`deck-card tone-card -mx-1 flex h-48 w-28 min-w-0 flex-col justify-between rounded-3xl bg-tone p-3 shadow-card transition-transform duration-200 hover:-translate-y-2 motion-reduce:transition-none sm:h-64 sm:w-48 sm:p-6 ${card.className} lg:mx-0 lg:h-auto lg:min-h-40 lg:w-auto lg:flex-1 lg:translate-y-0 lg:rotate-0 lg:justify-start lg:gap-1 lg:p-4 lg:shadow-none`}
          style={{ "--fan-from": card.fanFrom } as CSSProperties}
        >
          <span className="text-sm font-medium text-muted">
            {CATEGORY_LABELS[card.category]}
            <span className="hidden whitespace-nowrap lg:inline">
              {" "}
              · {card.minutes} min
            </span>
          </span>
          <CategoryArt
            category={card.category}
            className="h-11 w-11 sm:h-18 sm:w-18 lg:order-last lg:mt-auto lg:h-12 lg:w-12 lg:self-end"
          />
          <span className="text-base leading-snug font-bold text-ink sm:text-xl sm:leading-tight lg:text-base">
            {card.title}
          </span>
        </div>
      ))}
    </div>
  );
}
