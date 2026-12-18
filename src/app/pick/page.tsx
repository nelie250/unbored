import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Help me pick",
};

export default function PickPage() {
  return (
    <div className="flex flex-1 flex-col bg-stone-50 text-stone-900">
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-10 sm:max-w-lg sm:px-6 sm:py-16">
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
          Help me pick
        </h1>
        <p className="text-lg text-stone-600">
          Soon you will choose your mood, how much time you have, and your
          budget here. We are still building this part.
        </p>
        <Link
          href="/"
          className="inline-flex min-h-12 w-fit items-center justify-center rounded-xl border border-stone-300 bg-white px-5 text-base font-medium text-stone-900 transition-colors hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-50 focus-visible:outline-none"
        >
          Back to home
        </Link>
      </main>
    </div>
  );
}
