"use client";

import { useSyncExternalStore } from "react";

import { msUntilTomorrow, toLocalDayKey } from "@/lib/calendar";

function subscribe(listener: () => void): () => void {
  let timer = 0;
  function waitForMidnight() {
    timer = window.setTimeout(() => {
      listener();
      waitForMidnight();
    }, msUntilTomorrow(new Date()));
  }
  waitForMidnight();
  // Timers stop while a device sleeps, so look again on return.
  document.addEventListener("visibilitychange", listener);
  window.addEventListener("focus", listener);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", listener);
    window.removeEventListener("focus", listener);
  };
}

const getSnapshot = () => toLocalDayKey(new Date());
const getServerSnapshot = () => null;

/**
 * The user's local day, e.g. "2026-12-31", kept right past midnight. Null on
 * the server and while hydrating, because only the device knows its date.
 */
export function useToday(): string | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
