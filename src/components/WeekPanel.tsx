"use client";

import { useId } from "react";

import { CheckIcon } from "@/components/Icons";
import { panelClasses } from "@/components/ui";
import { useHistory } from "@/hooks/useHistory";
import { useToday } from "@/hooks/useToday";
import { together } from "@/lib/text";
import { lastSevenDays } from "@/lib/week";

/** The last 7 days on Home, with a check on each day something was finished. */
export function WeekPanel() {
  const titleId = useId();
  const today = useToday();
  const { entries, streak } = useHistory();
  // Nothing until the device has told us its date. The space is kept free.
  const days = today === null ? [] : lastSevenDays(entries, today);

  return (
    <section
      aria-labelledby={titleId}
      className={`${panelClasses} flex flex-col gap-4 p-5`}
    >
      <h2 id={titleId} className="text-lg font-bold tracking-tight text-ink">
        This week
      </h2>
      <ul role="list" className="grid min-h-15 grid-cols-7">
        {days.map(({ dayKey, name, done, isToday }) => (
          <li key={dayKey} className="flex flex-col items-center gap-2">
            <span
              aria-hidden="true"
              className={`flex h-7 w-7 items-center justify-center rounded-full border xl:h-8 xl:w-8 ${
                done
                  ? "border-outline bg-action text-on-action"
                  : "border-muted"
              }`}
            >
              {done ? <CheckIcon strokeWidth={3} className="h-4 w-4" /> : null}
            </span>
            <span
              aria-hidden="true"
              className={`text-sm leading-5 ${isToday ? "font-semibold text-ink" : "text-muted"}`}
            >
              {isToday ? "Today" : name[0]}
            </span>
            <span className="sr-only">
              {isToday ? "Today" : name}: {done ? "done" : "nothing yet"}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-base text-muted">
        {streak.current > 0
          ? `${together(streak.current, streak.current === 1 ? "day" : "days")} in a row · ${together(streak.doneToday, "done today")}`
          : "Finish something to start a streak."}
      </p>
    </section>
  );
}
