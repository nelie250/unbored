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
    className: "translate-y-3 -rotate-12 pr-8 sm:pr-10",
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
    className: "translate-y-3 rotate-11 pl-9 sm:pl-12",
    fanFrom: "-90%",
  },
];

/** On phones only the card on top is big enough for words. */
const wordsClasses = ({ category }: DeckCard) =>
  category === "create" ? "" : "max-sm:hidden";

/** Decorative deck shown on Home until the first activity is drawn. */
export function ActivityDeck() {
  return (
    <div
      aria-hidden="true"
      className="flex justify-center py-2 max-[22rem]:scale-85 sm:py-8"
    >
      {DECK.map((card) => (
        <div
          key={card.category}
          data-tone={card.category}
          className={`deck-card tone-card -mx-6 flex h-28 w-23 min-w-0 flex-col justify-between rounded-[20px] border-[2.5px] border-outline bg-tone p-2 shadow-hard-sm transition-transform duration-200 hover:-translate-y-2 motion-reduce:transition-none sm:-mx-3.5 sm:h-60 sm:w-36 sm:p-3 sm:shadow-card tall:h-32 ${card.className}`}
          style={{ "--fan-from": card.fanFrom } as CSSProperties}
        >
          <span
            className={`font-mono text-xs leading-4 font-bold text-muted uppercase ${wordsClasses(card)}`}
          >
            {CATEGORY_LABELS[card.category]}
            <span className="block max-sm:hidden">{card.minutes} min</span>
          </span>
          <CategoryArt
            category={card.category}
            className="hidden sm:block sm:h-14 sm:w-14"
          />
          <span
            className={`font-display text-sm leading-4 font-extrabold tracking-tight text-ink sm:text-lg sm:leading-5 ${wordsClasses(card)}`}
          >
            {card.title}
          </span>
        </div>
      ))}
    </div>
  );
}
