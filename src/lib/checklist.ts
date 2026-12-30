/** Adds the step index to the ticked list, or removes it if already there. */
export function toggleStep(ticked: readonly number[], index: number): number[] {
  return ticked.includes(index)
    ? ticked.filter((tickedIndex) => tickedIndex !== index)
    : [...ticked, index];
}

/** True when there is at least one step and every step is ticked. */
export function allStepsDone(
  ticked: readonly number[],
  stepCount: number,
): boolean {
  return stepCount > 0 && ticked.length >= stepCount;
}

/** Progress text such as "2 of 3 done". */
export function formatStepProgress(
  ticked: readonly number[],
  stepCount: number,
): string {
  return `${ticked.length} of ${stepCount} done`;
}
