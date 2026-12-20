import type { Metadata } from "next";
import Link from "next/link";

import { SparklesIcon, WifiOffIcon } from "@/components/Icons";

export const metadata: Metadata = {
  title: "Offline",
};

export default function OfflinePage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-col items-start gap-4 rounded-3xl border border-line/60 bg-surface/70 p-6 shadow-card backdrop-blur-md sm:p-8">
        <span
          aria-hidden="true"
          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-amber/15 text-streak-ink"
        >
          <WifiOffIcon className="h-5 w-5" />
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          You&apos;re offline
        </h1>
        <p className="leading-relaxed text-muted">
          That page isn&apos;t saved for offline use yet. Your saved activities,
          history and timer still work.
        </p>
        <Link
          href="/"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-primary to-brand-pink px-5 text-base font-semibold text-on-accent shadow-card transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-lift focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          <SparklesIcon className="h-5 w-5" />
          Back to home
        </Link>
      </div>
    </main>
  );
}
