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
