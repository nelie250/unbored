import type { Metadata } from "next";
import Link from "next/link";

import { SparklesIcon, WifiOffIcon } from "@/components/Icons";
import {
  containerClasses,
  mainProps,
  pageTitleClasses,
  solidButtonClasses,
} from "@/components/ui";

export const metadata: Metadata = {
  title: "Offline",
};

export default function OfflinePage() {
  return (
    <main {...mainProps} className={`${containerClasses} gap-8`}>
      <div className="flex flex-col items-start gap-4">
        <WifiOffIcon className="h-6 w-6 text-primary" />
        <h1 className={pageTitleClasses}>You&apos;re offline</h1>
        <p className="text-base leading-relaxed text-muted">
          That page isn&apos;t saved for offline use yet. Your saved activities,
          history and timer still work.
        </p>
        <Link href="/" className={solidButtonClasses}>
          <SparklesIcon className="h-4 w-4" />
          Back to home
        </Link>
      </div>
    </main>
  );
}
