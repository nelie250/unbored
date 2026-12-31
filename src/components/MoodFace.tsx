import type { ReactNode } from "react";

import type { Category, Mood } from "@/types/activity";

export type Face = Mood | "any" | "happy";

const EYES = (
  <>
    <circle cx="14" cy="17" r="2.2" fill="currentColor" stroke="none" />
    <circle cx="26" cy="17" r="2.2" fill="currentColor" stroke="none" />
  </>
);

const BIG_SMILE = (
  <path d="M12.5 23h15a7.5 7.5 0 0 1-15 0Z" fill="currentColor" />
);

const FEATURES: Record<Face, ReactNode> = {
  any: (
    <>
      <circle cx="14" cy="17" r="2.2" fill="currentColor" stroke="none" />
      <path d="M23 17.5c1.5-2 4.5-2 6 0M14 25c3 3.5 9 3.5 12 0" />
    </>
  ),
  bored: (
    <>
      <path d="M10.5 16h7M22.5 16h7M14.5 27l11-2" />
      <path
        d="M11.8 16a2.4 2.4 0 0 0 4.8 0ZM23.8 16a2.4 2.4 0 0 0 4.8 0Z"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  tired: (
    <>
      <path d="M10.5 16.5c1.5 2.4 5.5 2.4 7 0M22.5 16.5c1.5 2.4 5.5 2.4 7 0" />
      <ellipse cx="20" cy="27" rx="2.6" ry="3.2" fill="currentColor" />
    </>
  ),
  motivated: (
    <>
      <path d="M11 12c1.5-2 4.5-2 6 0M23 12c1.5-2 4.5-2 6 0" />
      {EYES}
      {BIG_SMILE}
    </>
  ),
  adventurous: (
    <>
      <path
        d="M8 14h24M9.5 14h9v2.5a4.5 4.5 0 0 1-9 0ZM21.5 14h9v2.5a4.5 4.5 0 0 1-9 0Z"
        fill="currentColor"
      />
      <path d="M14 26c4 3 9 2.5 12-1.5" />
    </>
  ),
  lonely: (
    <>
      <path d="M10.5 13.5l5-2M29.5 13.5l-5-2M15 28c2.5-3 7.5-3 10 0" />
      {EYES}
    </>
  ),
  happy: (
    <>
      <path d="M10.5 17.5c1.5-3 5.5-3 7 0M22.5 17.5c1.5-3 5.5-3 7 0" />
      {BIG_SMILE}
    </>
  ),
};

const TONES: Partial<Record<Face, Category>> = {
  bored: "learn",
  tired: "relax",
  motivated: "help",
  adventurous: "explore",
  lonely: "connect",
};

interface MoodFaceProps {
  face: Face;
  className?: string;
}

/** Decorative face; the text next to it always carries the meaning. */
export function MoodFace({ face, className = "" }: MoodFaceProps) {
  const tone = TONES[face];
  let fill = "fill-tone";
  if (tone === undefined) {
    fill = face === "any" ? "fill-art-paper" : "fill-action";
  }
  return (
    <svg
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
      data-tone={tone}
      className={`text-tone-ink ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="20" cy="20" r="19" className={fill} stroke="none" />
      {FEATURES[face]}
    </svg>
  );
}
