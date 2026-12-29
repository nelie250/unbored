import type { ReactNode } from "react";

import type { Category } from "@/types/activity";

const PAPER = "fill-art-paper";
const BRIGHT = "fill-action";

const ART: Record<Category, ReactNode> = {
  create: (
    <>
      <path d="M8 55c5-6 8 3 13-2s7 2 11-1" />
      <g transform="rotate(38 38 28)">
        <path d="M31 6h14v34H31Z" className={BRIGHT} />
        <path d="M31 40h14l-7 13Z" className={PAPER} />
        <path d="M31 6h14v7H31Z" className={PAPER} />
      </g>
    </>
  ),
  learn: (
    <>
      <path d="M32 18C26 12 16 11 7 13v36c9-2 19-1 25 5Z" className={PAPER} />
      <path d="M32 18c6-6 16-7 25-5v36c-9-2-19-1-25 5Z" className={BRIGHT} />
      <path d="M14 23c4 0 8 .5 11 2.500M14 32c4 0 8 .5 11 2.500" />
    </>
  ),
  move: (
    <>
      <circle cx="32" cy="32" r="24" className={BRIGHT} />
      <path d="M8 32h48M32 8v48M15 15c9 9 9 25 0 34M49 15c-9 9-9 25 0 34" />
    </>
  ),
  connect: (
    <>
      <path
        d="M12 10h28a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H24l-9 8v-8h-3a6 6 0 0 1-6-6V16a6 6 0 0 1 6-6Z"
        className={PAPER}
      />
      <path
        d="M34 28h18a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6h-1v7l-8-7h-9a6 6 0 0 1-6-6V34a6 6 0 0 1 6-6Z"
        className={BRIGHT}
      />
      <path d="M37 39h.1M43 39h.1M49 39h.1" strokeWidth="4" />
    </>
  ),
  explore: (
    <>
      <path d="M5 58c6 0 11-2 15-7" strokeDasharray="1 6" />
      <path d="M6 28 58 7 43 53 28 38Z" className={PAPER} />
      <path d="M58 7 28 38v14l7-7" className={BRIGHT} />
    </>
  ),
  relax: (
    <>
      <path d="M20 19c-4-4 4-7 0-12M32 19c-4-4 4-7 0-12" />
      <path d="M44 31h5a7 7 0 0 1 0 14h-6" />
      <path
        d="M11 26h34v16a13 13 0 0 1-13 13h-8a13 13 0 0 1-13-13Z"
        className={PAPER}
      />
      <path d="M11 35h34v7H11Z" className={BRIGHT} />
    </>
  ),
  help: (
    <>
      <path
        d="M32 55C11 41 6 30 10 20c5-10 18-8 22 2 4-10 17-12 22-2 4 10-1 21-22 35Z"
        className={BRIGHT}
      />
      <path d="M17 27c0-4 2-6 5-6" />
    </>
  ),
};

interface CategoryArtProps {
  category: Category;
  className?: string;
}

/** Decorative drawing for a category; the category name is always shown too. */
export function CategoryArt({ category, className = "" }: CategoryArtProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      data-art={category}
      className={`text-tone-ink ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ART[category]}
    </svg>
  );
}
