/** What the pieces of every game share, so that the boards look related. */

/** Rounder on larger screens, where the pieces are larger too. */
export const pieceRadiusClasses = "rounded-xl sm:rounded-2xl";

export const pieceFocusClasses =
  "focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none";

/** A piece with a number, letter or picture in the middle. */
export const pieceClasses = `flex items-center justify-center ${pieceRadiusClasses} ${pieceFocusClasses}`;

/** The tray that pieces lie on. */
export const trayClasses =
  "border-[2.5px] border-outline bg-chip p-2 shadow-card sm:p-3";
