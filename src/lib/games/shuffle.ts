/** Returns a number in [0, 1), like Math.random. */
export type RandomSource = () => number;

/** Fisher-Yates shuffle that leaves the input unchanged. */
export function shuffle<T>(items: readonly T[], random: RandomSource): T[] {
  const result = [...items];
  for (let last = result.length - 1; last > 0; last -= 1) {
    const picked = Math.min(last, Math.floor(random() * (last + 1)));
    [result[last], result[picked]] = [result[picked], result[last]];
  }
  return result;
}
