"use client";

import { useCallback, useSyncExternalStore } from "react";

import { pruneSavedIds, removeSavedId, toggleSavedId } from "@/lib/saved";
import {
  SAVED_ACTIVITY_IDS_KEY,
  readSavedActivityIds,
  writeSavedActivityIds,
} from "@/lib/storage";

export interface UseSavedActivitiesResult {
  /** Ids of saved activities, in the order they were saved. */
  savedIds: readonly string[];
  /** Whether the given activity id is saved. */
  isSaved: (id: string) => boolean;
  /** Saves the id if it is not saved yet, or unsaves it. */
  toggleSaved: (id: string) => void;
  /** Unsaves the id; does nothing if it was not saved. */
  removeSaved: (id: string) => void;
  /** Removes saved ids that are no longer in the activity data. */
  pruneSaved: (validIds: ReadonlySet<string>) => void;
}

const listeners = new Set<() => void>();
const EMPTY_IDS: readonly string[] = [];

// Keep the snapshot reference stable between reads so React does not loop.
let cachedKey: string | null = null;
let cachedIds: readonly string[] = EMPTY_IDS;

function getSnapshot(): readonly string[] {
  const ids = readSavedActivityIds();
  const key = JSON.stringify(ids);
  if (key !== cachedKey) {
    cachedKey = key;
    cachedIds = ids;
  }
  return cachedIds;
}

/** The server and hydration pass always start unsaved (no hydration mismatch). */
function getServerSnapshot(): readonly string[] {
  return EMPTY_IDS;
}

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

function handleStorageEvent(event: StorageEvent): void {
  if (event.key === null || event.key === SAVED_ACTIVITY_IDS_KEY) {
    notifyListeners();
  }
}

let storageEventsAttached = false;

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!storageEventsAttached && typeof window !== "undefined") {
    window.addEventListener("storage", handleStorageEvent);
    storageEventsAttached = true;
  }
  return () => {
    listeners.delete(listener);
    if (
      listeners.size === 0 &&
      storageEventsAttached &&
      typeof window !== "undefined"
    ) {
      window.removeEventListener("storage", handleStorageEvent);
      storageEventsAttached = false;
    }
  };
}

/**
 * Reads and toggles saved activity ids in localStorage.
 *
 * Uses `useSyncExternalStore` with an empty server snapshot so the first
 * render matches the server HTML; the real saved ids appear after hydration.
 */
export function useSavedActivities(): UseSavedActivitiesResult {
  const savedIds = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const isSaved = useCallback(
    (id: string) => savedIds.includes(id),
    [savedIds],
  );

  const toggleSaved = useCallback((id: string) => {
    const current = readSavedActivityIds();
    writeSavedActivityIds(toggleSavedId(current, id));
    notifyListeners();
  }, []);

  const removeSaved = useCallback((id: string) => {
    const current = readSavedActivityIds();
    const next = removeSavedId(current, id);
    if (next.length === current.length) {
      return;
    }
    writeSavedActivityIds(next);
    notifyListeners();
  }, []);

  const pruneSaved = useCallback((validIds: ReadonlySet<string>) => {
    const current = readSavedActivityIds();
    const next = pruneSavedIds(current, validIds);
    if (next.length === current.length) {
      return;
    }
    writeSavedActivityIds(next);
    notifyListeners();
  }, []);

  return { savedIds, isSaved, toggleSaved, removeSaved, pruneSaved };
}
