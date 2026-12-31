import type { ReactNode } from "react";

import { CheckIcon } from "@/components/Icons";

interface ChoiceChipProps {
  /** Shared by the chips of one question. */
  name: string;
  value: string | number;
  label: string;
  checked: boolean;
  onSelect: () => void;
  /**
   * On phones the chips can fill a grid: as pills, or as white tiles with a
   * large picture above the label.
   */
  phone?: "pill" | "tile";
  /** For the hidden radio button, which is what gets the focus. */
  inputClassName?: string;
  /** A picture before the label. */
  children?: ReactNode;
}

const phoneClasses = {
  pill: "max-sm:justify-center max-sm:px-1.5 max-sm:text-sm",
  tile: "max-sm:h-16 tall:h-18 max-sm:flex-col max-sm:justify-center max-sm:gap-0.5 max-sm:rounded-2xl max-sm:px-0.5 max-sm:text-sm max-sm:leading-5 max-sm:peer-not-checked:border-transparent max-sm:peer-not-checked:bg-chip max-sm:peer-checked:bg-surface max-sm:peer-checked:text-ink",
};

/** One answer of a question where only one can be chosen. */
export function ChoiceChip({
  name,
  value,
  label,
  checked,
  onSelect,
  phone,
  inputClassName = "",
  children,
}: ChoiceChipProps) {
  return (
    // Relative, so that in a row that scrolls the radio button moves along.
    <label className="group relative block shrink-0 cursor-pointer">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onSelect}
        className={`peer sr-only ${inputClassName}`}
      />
      {/* Styled with :checked, so a tap shows even before the page's
          JavaScript is ready. The check, the shadow and the tilt keep the
          choice from depending on the fill alone. */}
      <span
        className={`relative flex min-h-11 items-center gap-2 rounded-full border-[2.5px] border-edge bg-surface px-3 text-base font-medium whitespace-nowrap text-ink transition-transform duration-150 peer-checked:-rotate-2 peer-checked:bg-action peer-checked:font-extrabold peer-checked:text-on-action peer-checked:shadow-hard-sm peer-focus-visible:ring-2 peer-focus-visible:ring-focus peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-canvas peer-focus-visible:outline-none peer-not-checked:hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:peer-not-checked:hover:translate-y-0 ${phone ? phoneClasses[phone] : ""}`}
      >
        {children}
        {/* The hidden copy is as wide as the bold text, so choosing an answer
            does not move the others. */}
        <span
          data-label={label}
          className="grid justify-items-center after:invisible after:h-0 after:overflow-hidden after:font-extrabold after:content-[attr(data-label)]"
        >
          {label}
        </span>
        {/* On the corner, clear of the words. */}
        <CheckIcon
          data-check
          strokeWidth={4}
          className="absolute -top-2 -right-1.5 hidden h-5 w-5 rounded-full border-2 border-tone-ink bg-art-paper p-0.5 text-tone-ink group-has-checked:block"
        />
      </span>
    </label>
  );
}
