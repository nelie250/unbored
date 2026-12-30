"use client";

import { useState } from "react";

import { ShareIcon } from "@/components/Icons";
import { solidButtonClasses } from "@/components/ui";
import { shareText, type ShareOutcome } from "@/lib/share";

const MESSAGES: Record<ShareOutcome, string> = {
  shared: "",
  cancelled: "",
  copied: "Copied. Paste it wherever you like.",
  failed: "That did not work. Select the text above to copy it.",
};

/** Shows exactly what will be shared, and shares or copies it. */
export function ShareResult({ text }: { text: string }) {
  const [message, setMessage] = useState("");

  async function handleShare() {
    setMessage("");
    const outcome = await shareText(text, {
      share: navigator.share?.bind(navigator),
      clipboard: navigator.clipboard,
    });
    setMessage(MESSAGES[outcome]);
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-base leading-relaxed text-ink select-all">{text}</p>
      <button
        type="button"
        onClick={handleShare}
        className={solidButtonClasses}
      >
        <ShareIcon className="h-4 w-4" />
        Share result
      </button>
      <p aria-live="polite" className="min-h-6 text-base text-ink">
        {message}
      </p>
    </div>
  );
}
