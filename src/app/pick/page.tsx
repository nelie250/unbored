import type { Metadata } from "next";
import { Suspense } from "react";

import { PickScreen } from "@/components/PickScreen";

export const metadata: Metadata = {
  title: "Help me pick",
};

function PickFallback() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <p className="w-fit rounded-full border border-line/50 bg-surface/70 px-4 py-2 text-lg text-muted backdrop-blur-md">
        Loading…
      </p>
    </main>
  );
}

export default function PickPage() {
  return (
    <Suspense fallback={<PickFallback />}>
      <PickScreen />
    </Suspense>
  );
}
