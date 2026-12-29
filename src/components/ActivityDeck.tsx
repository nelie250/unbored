import type { CSSProperties } from "react";

import { CategoryArt } from "@/components/CategoryArt";
import { CATEGORY_LABELS } from "@/lib/categories";
import type { Category } from "@/types/activity";

interface DeckCard {
  category: Category;
  title: string;
  className: string;
  /** Where the card starts before the pile fans out. */
  fanFrom: string;
}

const DECK: DeckCard[] = [
  {
    category: "relax",
    title: "Take five slow breaths",
    className: "translate-y-4 -rotate-6",
    fanFrom: "90%",
  },
  {
    category: "create",
    title: "Sketch the object closest to you",
    className: "z-10",
    fanFrom: "0%",
  },
  {
    category: "explore",
    title: "Walk down a new street",
    className: "translate-y-4 rotate-6 pl-4 sm:pl-8",
    fanFrom: "-90%",
  },
];

/** Decorative deck shown on Home until the first activity is drawn. */
export function ActivityDeck() {
  return (
    <div aria-hidden="true" className="flex justify-center py-6">
      {DECK.map((card) => (
        <div
          key={card.category}
          data-tone={card.category}
          className={`deck-card tone-card -mx-1 flex h-48 w-28 shrink-0 flex-col justify-between rounded-3xl bg-tone p-3 shadow-card transition-transform duration-200 hover:-translate-y-2 motion-reduce:transition-none sm:h-64 sm:w-48 sm:p-6 ${card.className}`}
          style={{ "--fan-from": card.fanFrom } as CSSProperties}
        >
          <span className="text-sm font-medium text-muted">
            {CATEGORY_LABELS[card.category]}
          </span>
          <CategoryArt
            category={card.category}
            className="h-11 w-11 sm:h-18 sm:w-18"
          />
          <span className="text-base leading-snug font-bold text-ink sm:text-xl sm:leading-tight">
            {card.title}
          </span>
        </div>
      ))}
    </div>
  );
}
