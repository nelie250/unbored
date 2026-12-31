import type { ReactNode } from "react";

import { CheckIcon } from "@/components/Icons";

/** A bar of equal buttons, of which one is chosen. */
export const segmentBarClasses =
  "grid auto-cols-fr grid-flow-col rounded-3xl border border-muted bg-chip lg:rounded-xl";

/** From these widths up the check is inside the segment, not on its corner. */
const sizeClasses = {
  large: {
    button: "sm:min-w-32 sm:px-4 sm:text-base lg:rounded-lg lg:px-9",
    check:
      "lg:top-1/2 lg:right-auto lg:left-2.5 lg:-translate-y-1/2 lg:border-0 lg:bg-transparent lg:p-0 lg:text-on-accent",
  },
  compact: {
    button: "flex items-center justify-center sm:rounded-lg",
    check:
      "sm:top-1/2 sm:right-2 sm:h-3.5 sm:w-3.5 sm:-translate-y-1/2 sm:border-0 sm:bg-transparent sm:p-0 sm:text-on-accent",
  },
};

interface SegmentProps {
  pressed: boolean;
  onPress: () => void;
  /** `compact` is for a bar at the end of a row, from `sm` up. */
  size?: keyof typeof sizeClasses;
  /** Its name, when it only shows an icon. */
  label?: string;
  children: ReactNode;
}

/** The same check, border and two-tone ring as the answers on Pick. */
export function Segment({
  pressed,
  onPress,
  size = "large",
  label,
  children,
}: SegmentProps) {
  return (
    <div className="relative flex">
      <button
        type="button"
        aria-label={label}
        title={label}
        aria-pressed={pressed}
        onClick={onPress}
        className={`min-h-11 w-full cursor-pointer rounded-full border-2 border-transparent px-1 text-center text-sm leading-tight font-medium text-ink transition-colors duration-150 focus-visible:ring-4 focus-visible:inset-ring-2 focus-visible:ring-focus focus-visible:inset-ring-surface focus-visible:outline-none focus-visible:ring-inset aria-pressed:border-ink aria-pressed:bg-primary aria-pressed:font-semibold aria-pressed:text-on-accent motion-reduce:transition-none ${sizeClasses[size].button}`}
      >
        {children}
      </button>
      {pressed ? (
        <CheckIcon
          data-check
          strokeWidth={4}
          className={`pointer-events-none absolute -top-2 -right-1.5 h-5 w-5 rounded-full border-2 border-ink bg-surface p-0.5 text-ink ${sizeClasses[size].check}`}
        />
      ) : null}
    </div>
  );
}
