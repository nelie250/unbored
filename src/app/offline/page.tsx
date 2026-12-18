import type { Metadata } from "next";
import Link from "next/link";

import { SparklesIcon, WifiOffIcon } from "@/components/Icons";

export const metadata: Metadata = {
  title: "Offline",
};

export default function OfflinePage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-col items-start gap-4 rounded-3xl border border-stone-200/80 bg-white/80 p-6 shadow-xl shadow-stone-900/[0.04] backdrop-blur-sm sm:p-8">
        <span
          aria-hidden="true"
          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-800"
        >
          <WifiOffIcon className="h-5 w-5" />
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl">
          You&apos;re offline
        </h1>
        <p className="leading-relaxed text-stone-600">
          That page isn&apos;t saved for offline use yet. Your saved activities,
          history and timer still work.
        </p>
        <Link
          href="/"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-teal-700 px-5 text-base font-semibold text-white shadow-lg shadow-teal-800/20 transition-all duration-150 hover:-translate-y-0.5 hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-50 focus-visible:outline-none active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          <SparklesIcon className="h-5 w-5" />
          Back to home
        </Link>
      </div>
    </main>
  );
}
