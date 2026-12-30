import { mainProps } from "@/components/ui";

/** Hidden until focused; lets keyboard users jump past the navigation. */
export function SkipLink() {
  return (
    <a
      href={`#${mainProps.id}`}
      className="fixed top-2 left-2 z-50 inline-flex min-h-12 -translate-y-20 items-center rounded-full bg-primary px-6 text-base font-semibold text-on-accent focus:translate-y-0 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none"
    >
      Skip to content
    </a>
  );
}
