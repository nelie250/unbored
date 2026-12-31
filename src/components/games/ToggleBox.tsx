import { CheckIcon } from "@/components/Icons";

/** The box inside a button that switches something on and off. */
export function ToggleBox({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-5 w-5 items-center justify-center rounded-md border-2 border-current"
    >
      {on ? <CheckIcon className="h-4 w-4" /> : null}
    </span>
  );
}
