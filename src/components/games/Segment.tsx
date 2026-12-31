import type { ReactNode } from "react";

import { CheckIcon } from "@/components/Icons";

/** A bar of equal buttons, of which one is chosen. */
export const segmentBarClasses =
  "grid auto-cols-fr grid-flow-col rounded-3xl border-[2.5px] border-edge bg-surface lg:rounded-xl";

/** From these widths up the check is inside the segment, not on its corner. */
const sizeClasses = {
  large: {
    button: "sm:min-w-32 sm:px-4 sm:text-base lg:rounded-lg lg:px-7",
    check:
      "lg:top-1/2 lg:right-auto lg:left-2 lg:h-4 lg:w-4 lg:-translate-y-1/2 lg:border-0 lg:bg-transparent lg:p-0",
  },
  compact: {
    button: "flex items-center justify-center gap-1.5 sm:rounded-lg",
    check:
      "sm:top-1/2 sm:right-2 sm:h-3.5 sm:w-3.5 sm:-translate-y-1/2 sm:border-0 sm:bg-transparent sm:p-0",
  },
};

interface SegmentProps {
  pressed: boolean;
  onPress: () => void;
  /** `compact` is for a bar at the end of a row, from `sm` up. */
  size?: keyof typeof sizeClasses;
  /** Its name, for a segment with only an icon. */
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
        aria-pressed={pressed}
        aria-label={label}
        title={label}
        onClick={onPress}
        className={`min-h-11 w-full cursor-pointer rounded-full border-2 border-transparent px-1 text-center text-sm leading-tight font-medium text-ink transition-colors duration-150 focus-visible:ring-4 focus-visible:inset-ring-2 focus-visible:ring-focus focus-visible:inset-ring-surface focus-visible:outline-none focus-visible:ring-inset aria-pressed:border-edge aria-pressed:bg-action aria-pressed:font-extrabold aria-pressed:text-on-action motion-reduce:transition-none ${sizeClasses[size].button}`}
      >
        {children}
      </button>
      {pressed ? (
        <CheckIcon
          data-check
          strokeWidth={4}
          className={`pointer-events-none absolute -top-2 -right-1.5 h-5 w-5 rounded-full border-2 border-tone-ink bg-art-paper p-0.5 text-tone-ink ${sizeClasses[size].check}`}
        />
      ) : null}
    </div>
  );
}
