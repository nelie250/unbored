import { THEMES, type Settings, type Theme } from "@/types/settings";

export const DEFAULT_SETTINGS: Settings = {
  theme: "light",
  unwindSound: false,
};

/** Browser bar colours: the canvas of each theme in globals.css. */
export const THEME_COLORS = { light: "#fff4e2", dark: "#0e2b22" } as const;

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
 * never flashes. Without `data-theme` the page is light. It cannot import anything, so it reads storage by itself.
 */
export function themeScript(settingsKey: string): string {
  return `try{var t=JSON.parse(localStorage.getItem(${JSON.stringify(settingsKey)})).theme;if(t==="dark"||t==="device")document.documentElement.dataset.theme=t}catch(e){}`;
}

/** Shows a theme on the page that is open. */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  if (theme === "light") {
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
