import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  DEFAULT_SETTINGS,
  THEME_COLORS,
  applyTheme,
  sanitizeSettings,
  themeScript,
} from "@/lib/settings";
import { SETTINGS_KEY, readSettings, writeSettings } from "@/lib/storage";

const root = document.documentElement;

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  delete root.dataset.theme;
  document.head.innerHTML = "";
});

describe("settings", () => {
  it("are light and silent by default", () => {
    expect(SETTINGS_KEY).toBe("unbored:v1:settings");
    expect(readSettings()).toEqual({ theme: "light", unwindSound: false });
  });

  it("round-trip through storage", () => {
    writeSettings({ theme: "dark", unwindSound: true });
    expect(readSettings()).toEqual({ theme: "dark", unwindSound: true });
  });

  it.each([null, 3, "dark", [], {}, { theme: "pink", unwindSound: "yes" }])(
    "use the defaults for %j",
    (value) => {
      expect(sanitizeSettings(value)).toEqual(DEFAULT_SETTINGS);
    },
  );

  it("keep what is good when another part is missing", () => {
    expect(sanitizeSettings({ theme: "light" })).toEqual({
      theme: "light",
      unwindSound: false,
    });
  });
});

describe("the theme script", () => {
  const run = () => {
    // The same text that goes in the page.
    const script = document.createElement("script");
    script.textContent = themeScript(SETTINGS_KEY);
    new Function(script.textContent)();
  };

  it.each(["dark", "device"] as const)("sets a chosen %s theme", (theme) => {
    writeSettings({ ...DEFAULT_SETTINGS, theme });
    run();
    expect(root.dataset.theme).toBe(theme);
  });

  it.each([null, "{", "null", "[]", '{"theme":"light"}', '{"theme":"x"}'])(
    "leaves the page light for %s",
    (raw) => {
      if (raw !== null) {
        localStorage.setItem(SETTINGS_KEY, raw);
      }
      expect(run).not.toThrow();
      expect(root.dataset.theme).toBeUndefined();
    },
  );
});

it("applies a theme to the page and the browser's bar, and undoes it", () => {
  for (const theme of ["light", "dark"] as const) {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.media = `(prefers-color-scheme: ${theme})`;
    meta.content = THEME_COLORS[theme];
    document.head.append(meta);
  }
  const bars = () =>
    [...document.querySelectorAll("meta")].map(({ content }) => content);

  applyTheme("dark");
  expect(root.dataset.theme).toBe("dark");
  expect(bars()).toEqual([THEME_COLORS.dark, THEME_COLORS.dark]);

  applyTheme("device");
  expect(root.dataset.theme).toBe("device");
  expect(bars()).toEqual([THEME_COLORS.light, THEME_COLORS.dark]);

  applyTheme("light");
  expect(root.dataset.theme).toBeUndefined();
  expect(bars()).toEqual([THEME_COLORS.light, THEME_COLORS.light]);
});
