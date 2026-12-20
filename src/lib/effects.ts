/**
 * Pure helpers for the ambient click ripples, kept out of React so the cap and
 * colour cycling can be unit-tested.
 */

export const MAX_RIPPLES = 4;
export const RIPPLE_LIFETIME_MS = 2400;

/** Ripple colours, cycled in order so each tap feels a little different. */
export const RIPPLE_COLORS = [
  "var(--color-glow-violet)",
  "var(--color-glow-pink)",
  "var(--color-glow-peach)",
  "var(--color-glow-amber)",
  "var(--color-glow-sky)",
] as const;

export interface Ripple {
  id: number;
  x: number;
  y: number;
  color: string;
}

export function rippleColorFor(index: number): string {
  const count = RIPPLE_COLORS.length;
  return RIPPLE_COLORS[((index % count) + count) % count];
}

/** Adds a ripple and keeps only the newest `limit` ripples. */
export function addRipple(
  ripples: readonly Ripple[],
  ripple: Ripple,
  limit: number = MAX_RIPPLES,
): Ripple[] {
  const next = [...ripples, ripple];
  return next.length > limit ? next.slice(next.length - limit) : next;
}
