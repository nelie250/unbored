"use client";

import { WifiOffIcon } from "@/components/Icons";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

/** Small banner shown while the browser reports that it is offline. */
export function OfflineNotice() {
  const online = useOnlineStatus();

  if (online) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-amber-200/80 bg-amber-50/90 px-4 py-2 text-center text-sm font-medium text-amber-950"
    >
      <span className="inline-flex items-center justify-center gap-2">
        <WifiOffIcon className="h-4 w-4 shrink-0" />
        You&apos;re offline, everything still works.
      </span>
    </div>
  );
}
