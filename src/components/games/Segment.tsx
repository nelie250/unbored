import type { ReactNode } from "react";

import { CheckIcon } from "@/components/Icons";

/** A bar of equal buttons, of which one is chosen. */
export const segmentBarClasses =
  "grid auto-cols-fr grid-flow-col rounded-3xl border border-muted bg-chip";

interface SegmentProps {
  pressed: boolean;
  onPress: () => void;
  children: ReactNode;
}

/** The same check, border and two-tone ring as the answers on Pick. */
export function Segment({ pressed, onPress, children }: SegmentProps) {
  return (
    <div className="relative flex">
      <button
        type="button"
        aria-pressed={pressed}
        onClick={onPress}
        className="min-h-11 w-full cursor-pointer rounded-full border-2 border-transparent px-1 text-center text-sm leading-tight font-medium text-ink transition-colors duration-150 focus-visible:ring-4 focus-visible:inset-ring-2 focus-visible:ring-focus focus-visible:inset-ring-surface focus-visible:outline-none focus-visible:ring-inset aria-pressed:border-ink aria-pressed:bg-primary aria-pressed:font-semibold aria-pressed:text-on-accent motion-reduce:transition-none sm:min-w-32 sm:px-4 sm:text-base"
      >
        {children}
      </button>
      {pressed ? (
        <CheckIcon
          data-check
          strokeWidth={4}
          className="pointer-events-none absolute -top-2 -right-1.5 h-5 w-5 rounded-full border-2 border-ink bg-surface p-0.5 text-ink"
        />
      ) : null}
    </div>
  );
}
