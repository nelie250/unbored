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

/** A plain panel, for the parts of a desktop page. */
export const panelClasses =
  "rounded-3xl border-[2.5px] border-outline bg-surface shadow-card";

export const sectionTitleClasses =
  "text-section font-extrabold tracking-tight text-ink lg:text-section-lg";

export const textLinkClasses =
  "inline-flex min-h-11 items-center rounded-lg px-2 text-base font-semibold text-accent-ink underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none";

/** A large title with a `Highlight` in it. */
export const heroTitleClasses =
  "text-title font-extrabold tracking-tight text-ink lg:text-title-lg";

export const pageTitleClasses =
  "text-4xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-3xl";

/**
 * Every button: an outline and a hard shadow, which it covers when pressed. The
 * tests look for `border`, so the real width has to win over it.
 */
const buttonClasses =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[2.5px]! text-base shadow-hard-sm transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:translate-y-0";

const buttonSizeClasses =
  "min-h-12 px-6 font-semibold lg:min-h-11 lg:px-5 lg:py-2 lg:leading-5";

/** "Surprise me": a big round button that is pushed down into its shadow. */
export const roundActionClasses =
  "flex h-40 w-40 shrink-0 sm:h-49 sm:w-49 items-center justify-center rounded-full border-[3px] border-outline bg-action p-6 text-center font-display text-2xl leading-7 sm:text-3xl sm:leading-8 font-extrabold tracking-tight text-on-action shadow-press transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-1.5 active:shadow-pressed focus-visible:ring-3 focus-visible:ring-focus focus-visible:ring-offset-4 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:translate-y-0";

/** From `lg` up only this one is large; the others are 44px high. */
export const primaryActionClasses = `${buttonClasses} min-h-16 border-outline bg-action px-8 font-bold text-on-action lg:min-h-14`;

export const solidButtonClasses = `${buttonClasses} ${buttonSizeClasses} border-outline bg-primary text-on-accent`;

export const secondaryButtonClasses = `${buttonClasses} ${buttonSizeClasses} border-edge bg-chip text-ink`;

/** On the forest panel, with a colour of its own: `bg-art-paper` or a tone. */
export const paleButtonClasses = `${buttonClasses} ${buttonSizeClasses} border-outline text-tone-ink`;

export const dangerButtonClasses = `${buttonClasses} ${buttonSizeClasses} border-edge bg-chip text-danger`;

export const dangerSolidButtonClasses = `${buttonClasses} ${buttonSizeClasses} border-outline bg-danger text-on-danger`;

export const cardClasses =
  "activity-card tone-card relative flex flex-col gap-6 overflow-hidden rounded-3xl border-[2.5px] border-outline bg-tone p-6 shadow-card sm:p-8 lg:gap-4 lg:p-6";
