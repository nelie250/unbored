/** "device" follows the light or dark setting of the phone or computer. */
export const THEMES = ["light", "dark", "device"] as const;

export type Theme = (typeof THEMES)[number];

/** Everything on the settings page, as kept in localStorage. */
export interface Settings {
  theme: Theme;
  /** Whether Unwind starts with its sound on. */
  unwindSound: boolean;
}
