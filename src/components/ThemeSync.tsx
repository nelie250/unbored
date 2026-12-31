"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { useSettings } from "@/hooks/useSettings";
import { applyTheme } from "@/lib/settings";
import { readSettings } from "@/lib/storage";

/** Keeps the theme right when it changes, also from another tab. */
export function ThemeSync() {
  const { settings } = useSettings();
  // Another page can bring its own browser bar colour.
  const pathname = usePathname();

  useEffect(() => {
    // Not from `settings`: while hydrating those are the defaults, which would
    // undo what the script in the page's head has set.
    applyTheme(readSettings().theme);
  }, [settings, pathname]);

  return null;
}
