import type { ReactNode } from "react";

import type { Category } from "@/types/activity";

/** The part of a heading that is stuck on: sun, or a pastel. */
export function Highlight({
  tone,
  children,
}: {
  tone?: Category;
  children: ReactNode;
}) {
  return (
    <span
      data-tone={tone}
      className={`inline-block -rotate-2 rounded-[10px] border-[2.5px] border-outline px-2 pb-1 text-tone-ink lg:px-3 ${tone ? "bg-tone" : "bg-action"}`}
    >
      {children}
    </span>
  );
}
