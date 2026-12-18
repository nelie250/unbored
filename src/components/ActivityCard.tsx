import type { ReactNode } from "react";

import type { Activity, Category } from "@/types/activity";

export const CATEGORY_LABELS: Record<Category, string> = {
  create: "Create",
  learn: "Learn",
  move: "Move",
  connect: "Connect",
  explore: "Explore",
  relax: "Relax",
  help: "Help",
};

interface ActivityCardProps {
  activity: Activity;
  /** Optional action buttons shown at the bottom of the card. */
  children?: ReactNode;
}

export function ActivityCard({ activity, children }: ActivityCardProps) {
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full bg-teal-50 px-2.5 py-0.5 font-medium text-teal-800">
          {CATEGORY_LABELS[activity.category]}
        </span>
        <span className="text-stone-600">{activity.minutes} min</span>
      </div>
      <h2 className="text-xl font-semibold text-stone-900">{activity.title}</h2>
      <p className="text-stone-700">{activity.description}</p>
      {children ? (
        <div className="flex flex-wrap gap-3 pt-1">{children}</div>
      ) : null}
    </article>
  );
}
