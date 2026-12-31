"use client";

import { useCallback, useSyncExternalStore } from "react";

import { DEFAULT_SETTINGS } from "@/lib/settings";
import { SETTINGS_KEY, readSettings, writeSettings } from "@/lib/storage";
import type { Settings } from "@/types/settings";

const listeners = new Set<() => void>();

// Keep the snapshot reference stable between reads so React does not loop.
let cachedKey: string | null = null;
let cachedSettings: Settings = DEFAULT_SETTINGS;

function getSnapshot(): Settings {
  const settings = readSettings();
  const key = JSON.stringify(settings);
  if (key !== cachedKey) {
    cachedKey = key;
    cachedSettings = settings;
  }
  return cachedSettings;
}

function getServerSnapshot(): Settings {
  return DEFAULT_SETTINGS;
}

function subscribe(listener: () => void): () => void {
  function handleStorage(event: StorageEvent) {
    if (event.key === null || event.key === SETTINGS_KEY) {
      listener();
    }
  }
  listeners.add(listener);
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

/** The settings; the defaults on the server and while hydrating. */
export function useSettings() {
  const settings = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const change = useCallback((changes: Partial<Settings>) => {
    writeSettings({ ...readSettings(), ...changes });
    for (const listener of listeners) {
      listener();
    }
  }, []);

  return { settings, change };
}
