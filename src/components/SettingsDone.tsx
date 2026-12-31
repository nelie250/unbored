"use client";

import { useEffect, useRef, useState } from "react";

import { CheckIcon } from "@/components/Icons";
import { focusTargetClasses } from "@/components/ui";
import type { SettingsDone as Done } from "@/lib/page";

const TEXTS: Record<Done, string> = {
  restored: "Your backup is restored.",
  deleted: "All your Unbored data is deleted from this device.",
};

function isDone(value: string | null): value is Done {
  return value !== null && Object.hasOwn(TEXTS, value);
}

/** Says what was done, after Settings was opened afresh for it. */
export function SettingsDone() {
  const [done, setDone] = useState<Done | null>(null);
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    // Not while rendering: the server does not know the whole address.
    const timer = window.setTimeout(() => {
      const value = new URLSearchParams(window.location.search).get("done");
      if (isDone(value)) {
        setDone(value);
        // A reload should not say it again.
        window.history.replaceState(null, "", "/settings");
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (done !== null) {
      ref.current?.focus();
    }
  }, [done]);

  return done === null ? null : (
    <p
      ref={ref}
      tabIndex={-1}
      className={`flex items-center gap-2 text-base font-semibold text-ink ${focusTargetClasses}`}
    >
      <CheckIcon className="h-5 w-5 shrink-0 text-primary" />
      {TEXTS[done]}
    </p>
  );
}
