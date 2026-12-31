import { useEffect, useRef, type ReactNode } from "react";

import { MoodFace } from "@/components/MoodFace";
import { cardClasses, focusTargetClasses } from "@/components/ui";
import type { Category } from "@/types/activity";

interface FinishCardProps {
  /** Names the card for screen readers. */
  label: string;
  tone: Category;
  heading: ReactNode;
  /** Focuses the heading, for when the game that was here has just ended. */
  focusOnMount: boolean;
  /** The result in more detail, and the best one. */
  children: ReactNode;
  /** The next steps, most useful first. */
  actions: ReactNode;
}

/** How every game ends: the result, then the details, then what to do next. */
export function FinishCard({
  label,
  tone,
  heading,
  focusOnMount,
  children,
  actions,
}: FinishCardProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Next.js runs effects again when it shows a kept page; focus only once.
  const focusPending = useRef(focusOnMount);

  useEffect(() => {
    if (focusPending.current) {
      focusPending.current = false;
      headingRef.current?.focus();
    }
  }, []);

  return (
    <section
      aria-label={label}
      data-tone={tone}
      className={`${cardClasses} mx-auto w-full max-w-2xl`}
    >
      <div className="flex items-center gap-4">
        <MoodFace face="happy" className="face-pop h-14 w-14 shrink-0" />
        <h2
          ref={headingRef}
          tabIndex={-1}
          className={`w-fit min-w-0 text-2xl leading-tight font-extrabold tracking-tight text-ink sm:text-4xl ${focusTargetClasses}`}
        >
          {heading}
        </h2>
      </div>
      {children}
      <div className="flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:flex-wrap">
        {actions}
      </div>
    </section>
  );
}
