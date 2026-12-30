import type { Metadata } from "next";
import { Suspense } from "react";

import { PickScreen } from "@/components/PickScreen";
import { containerClasses, mainProps } from "@/components/ui";

export const metadata: Metadata = {
  title: "Help me pick",
};

function PickFallback() {
  return (
    <main {...mainProps} className={`${containerClasses} gap-8`}>
      <p className="w-fit text-base text-muted">Loading…</p>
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
