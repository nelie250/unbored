import type { RandomSource } from "@/lib/games/shuffle";

/** Turns text into a whole number, so that similar texts give unrelated ones. */
function hashText(text: string): number {
  // FNV-1a.
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193);
  }
  return hash >>> 0;
}

/**
 * A random source that gives the same numbers for the same seed, on every
 * device. It uses whole-number maths only (mulberry32). Changing it changes
 * every daily puzzle.
 */
export function seededRandom(seed: string): RandomSource {
  let state = hashText(seed);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
