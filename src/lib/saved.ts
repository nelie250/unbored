/**
 * Returns a new saved-ids list with `id` added at the end, or removed when it
 * was already saved. Never changes the input list.
 */
export function toggleSavedId(
  savedIds: readonly string[],
  id: string,
): string[] {
  if (savedIds.includes(id)) {
    return savedIds.filter((savedId) => savedId !== id);
  }
  return [...savedIds, id];
}

/** Returns a new list with `id` removed; never changes the input list. */
export function removeSavedId(
  savedIds: readonly string[],
  id: string,
): string[] {
  return savedIds.filter((savedId) => savedId !== id);
}

/**
 * Returns a new list keeping only ids that still exist in the activity data.
 * Never changes the input list.
 */
export function pruneSavedIds(
  savedIds: readonly string[],
  validIds: ReadonlySet<string>,
): string[] {
  return savedIds.filter((savedId) => validIds.has(savedId));
}

/**
 * Returns a copy of the saved ids with the most recently saved first.
 * Saved ids are stored oldest first, so this reverses the order.
 */
export function savedIdsNewestFirst(savedIds: readonly string[]): string[] {
  return [...savedIds].reverse();
}
