"use client";

import { useId } from "react";

import { CheckIcon } from "@/components/Icons";
import { panelClasses, sectionTitleClasses } from "@/components/ui";
import { useHistory } from "@/hooks/useHistory";
import { useToday } from "@/hooks/useToday";
import { together } from "@/lib/text";
import { weekOf } from "@/lib/week";

/** Stamped by hand, so no two are quite straight. */
const TILTS = [
  "-rotate-6",
  "rotate-3",
  "-rotate-3",
  "rotate-6",
  "-rotate-2",
  "rotate-2",
  "-rotate-6",
] as const;

/** This week as a card with a stamp for each day something was finished. */
export function StampCard() {
  const titleId = useId();
  const today = useToday();
  const { entries, streak } = useHistory();
  // Nothing until the device has told us its date. The space is kept free.
  const days = today === null ? [] : weekOf(entries, today);

  return (
    <section
      aria-labelledby={titleId}
      className={`${panelClasses} flex flex-col justify-between gap-3 p-5`}
    >
      <h2 id={titleId} className={sectionTitleClasses}>
        Streak card
      </h2>
      <ul role="list" className="grid min-h-14 grid-cols-7">
        {days.map(({ dayKey, name, done, when }, index) => (
          <li key={dayKey} className="flex flex-col items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`flex h-8 w-8 items-center justify-center rounded-full border-2 ${
                done
                  ? `border-outline text-on-action ${TILTS[index]} ${index % 2 === 0 ? "bg-action" : "bg-stamp"}`
                  : when === "future"
                    ? "border-dashed border-muted"
                    : "border-muted"
              }`}
            >
              {done ? <CheckIcon strokeWidth={3} className="h-4 w-4" /> : null}
            </span>
            <span
              aria-hidden="true"
              className={`font-mono text-xs font-bold uppercase ${when === "today" ? "text-ink underline decoration-2 underline-offset-4" : "text-muted"}`}
            >
              {name[0]}
            </span>
            <span className="sr-only">
              {when === "today" ? "Today" : name}:{" "}
              {done ? "done" : when === "future" ? "still to come" : "nothing"}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-base text-muted">
        {streak.current > 0 ? (
          <>
            <span className="font-semibold text-ink">
              {together(streak.current, streak.current === 1 ? "day" : "days")}{" "}
              in a row
            </span>
            {" · "}
            <span className="whitespace-nowrap">
              {streak.doneToday} done today
            </span>
          </>
        ) : (
          "Finish something to start a streak."
        )}
      </p>
    </section>
  );
}
