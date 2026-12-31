/** Spread on every page's `<main>`, so the skip link can move focus to it. */
export const mainProps = { id: "main", tabIndex: -1 } as const;

/** For headings and messages that receive focus from code. */
export const focusTargetClasses =
  "scroll-mt-20 rounded-lg focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-4 focus-visible:ring-offset-canvas focus-visible:outline-none";

const containerBaseClasses =
  "page-enter scroll-mt-20 outline-none mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 sm:px-6 sm:py-12 lg:max-w-280 lg:py-10";

/** The play hub, with room for three columns. */
export const wideContainerClasses =
  "page-enter scroll-mt-20 outline-none mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-4 sm:gap-6 sm:px-6 sm:py-8 lg:max-w-280";

export const containerClasses = `${containerBaseClasses} py-8`;

/** Compact, so that the whole board fits on the screen. */
export const gameContainerClasses =
  "page-enter scroll-mt-20 outline-none mx-auto flex w-full max-w-280 flex-1 flex-col gap-(--game-gap) px-4 py-(--game-gap) sm:px-6";

/** From `lg` up the title is on the left, and the rest beside it. */
export const splitContainerClasses = `${containerClasses} lg:grid lg:grid-cols-[18rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-16 lg:gap-y-6`;

export const pageTitleClasses =
  "text-4xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-3xl";

/** From `lg` up only this one is a large pill; the others are 44px high. */
export const primaryActionClasses =
  "inline-flex min-h-16 items-center justify-center gap-2 rounded-full lg:min-h-14 bg-action px-8 text-base font-bold text-on-action transition-transform duration-150 hover:-translate-y-1 active:scale-95 motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

export const solidButtonClasses =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full lg:min-h-11 lg:rounded-xl lg:px-5 lg:py-2.5 lg:leading-5 bg-primary px-6 text-base font-semibold text-on-accent transition-transform duration-150 hover:-translate-y-1 active:scale-95 motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

export const secondaryButtonClasses =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full lg:min-h-11 lg:rounded-xl lg:px-5 lg:py-2.5 lg:leading-5 border border-muted bg-chip px-6 text-base font-semibold text-ink transition-transform duration-150 hover:-translate-y-1 active:scale-95 motion-reduce:active:scale-100 hover:bg-surface/60 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

export const dangerButtonClasses =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full lg:min-h-11 lg:rounded-xl lg:px-5 lg:py-2.5 lg:leading-5 border border-muted bg-chip px-6 text-base font-semibold text-danger transition-transform duration-150 hover:-translate-y-1 active:scale-95 motion-reduce:active:scale-100 hover:bg-surface/60 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

export const dangerSolidButtonClasses =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full lg:min-h-11 lg:rounded-xl lg:px-5 lg:py-2.5 lg:leading-5 bg-danger px-6 text-base font-semibold text-on-danger transition-transform duration-150 hover:-translate-y-1 active:scale-95 motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

export const cardClasses =
  "activity-card tone-card relative flex flex-col gap-6 overflow-hidden rounded-3xl bg-tone p-6 shadow-card sm:p-8 lg:gap-4 lg:p-6";
