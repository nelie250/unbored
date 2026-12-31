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
      className={`${panelClasses} grid h-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 rounded-[20px] px-3 py-2.5 sm:flex sm:flex-col sm:items-stretch sm:justify-between sm:gap-3 sm:rounded-3xl sm:p-5`}
    >
      <h2
        id={titleId}
        className={`${sectionTitleClasses} max-sm:text-base max-sm:leading-5`}
      >
        Streak card
      </h2>
      <ul
        role="list"
        className="col-start-2 row-span-2 row-start-1 flex min-h-6 gap-0.5 sm:grid sm:min-h-14 sm:grid-cols-7 sm:gap-0 tall:gap-1"
      >
        {days.map(({ dayKey, name, done, when }, index) => (
          <li key={dayKey} className="flex flex-col items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`flex h-6 w-6 items-center justify-center rounded-full border-2 sm:h-8 sm:w-8 sm:shrink-0 ${
                done
                  ? `border-outline text-on-action ${TILTS[index]} ${index % 2 === 0 ? "bg-action" : "bg-stamp"}`
                  : when === "future"
                    ? "border-dashed border-muted"
                    : "border-muted"
              }`}
            >
              {done ? (
                <CheckIcon
                  strokeWidth={3}
                  className="h-3.5 w-3.5 sm:h-4 sm:w-4"
                />
              ) : null}
            </span>
            <span
              aria-hidden="true"
              className={`font-mono text-xs font-bold uppercase max-sm:hidden ${when === "today" ? "text-ink underline decoration-2 underline-offset-4" : "text-muted"}`}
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
      <p className="text-sm leading-5 text-muted sm:text-base sm:leading-6">
        {streak.current > 0 ? (
          <>
            <span className="sm:font-semibold sm:text-ink">
              {together(streak.current, streak.current === 1 ? "day" : "days")}{" "}
              in a row
            </span>
            <span className="max-sm:hidden">
              {" · "}
              <span className="whitespace-nowrap">
                {streak.doneToday} done today
              </span>
            </span>
          </>
        ) : (
          <>
            <span className="sm:hidden">None yet</span>
            <span className="max-sm:hidden">
              Finish something to start a streak.
            </span>
          </>
        )}
      </p>
    </section>
  );
}
