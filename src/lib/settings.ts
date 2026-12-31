import { THEMES, type Settings, type Theme } from "@/types/settings";

export const DEFAULT_SETTINGS: Settings = {
  theme: "device",
  unwindSound: false,
};

/** Browser bar colours: the canvas of each theme in globals.css. */
export const THEME_COLORS = { light: "#d6f1e1", dark: "#0f3a2d" } as const;

/** Anything found in storage as valid settings; what is missing gets a default. */
export function sanitizeSettings(value: unknown): Settings {
  const saved: { theme?: unknown; unwindSound?: unknown } =
    typeof value === "object" && value !== null ? value : {};
  return {
    theme:
      THEMES.find((theme) => theme === saved.theme) ?? DEFAULT_SETTINGS.theme,
    unwindSound:
      typeof saved.unwindSound === "boolean"
        ? saved.unwindSound
        : DEFAULT_SETTINGS.unwindSound,
  };
}

/**
 * Runs in the page's head, before anything is drawn, so that a chosen theme
 * never flashes. It cannot import anything, so it reads storage by itself.
 */
export function themeScript(settingsKey: string): string {
  return `try{var t=JSON.parse(localStorage.getItem(${JSON.stringify(settingsKey)})).theme;if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
}

/** Shows a theme on the page that is open. */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  if (theme === "device") {
    delete root.dataset.theme;
  } else {
    root.dataset.theme = theme;
  }
  for (const meta of document.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"]',
  )) {
    const own = meta.media.includes("dark") ? "dark" : "light";
    meta.content = THEME_COLORS[theme === "device" ? own : theme];
  }
}
