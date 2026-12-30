/**
 * The cell to focus after a key press in a grid, or null for other keys.
 * Movement stops at the edges, so nobody loses their place.
 */
export function nextGridIndex(
  index: number,
  key: string,
  columns: number,
  count: number,
): number | null {
  const column = index % columns;
  const rowStart = index - column;
  switch (key) {
    case "ArrowLeft":
      return column > 0 ? index - 1 : index;
    case "ArrowRight":
      return column < columns - 1 && index + 1 < count ? index + 1 : index;
    case "ArrowUp":
      return index >= columns ? index - columns : index;
    case "ArrowDown":
      return index + columns < count ? index + columns : index;
    case "Home":
      return rowStart;
    case "End":
      return Math.min(rowStart + columns, count) - 1;
    default:
      return null;
  }
}
