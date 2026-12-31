const NO_BREAK_SPACE = "\u00a0";

/** Joins short words that belong together, so a line never ends between them. */
export function together(...parts: (string | number)[]): string {
  return parts.join(NO_BREAK_SPACE);
}

/** The same text with ordinary spaces, for text that leaves the app. */
export function plainSpaces(text: string): string {
  return text.replaceAll(NO_BREAK_SPACE, " ");
}
