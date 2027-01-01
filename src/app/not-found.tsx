import type { Metadata } from "next";
import Link from "next/link";

import {
  containerClasses,
  mainProps,
  pageTitleClasses,
  solidButtonClasses,
} from "@/components/ui";

export const metadata: Metadata = {
  title: "Page not found",
};

/** Next.js shows this for any address without a page. */
export default function NotFound() {
  return (
    <main {...mainProps} className={containerClasses}>
      <div className="flex flex-col items-start gap-4">
        <h1 className={pageTitleClasses}>Page not found</h1>
        <p className="text-base leading-relaxed text-muted">
          There is no page at this address.
        </p>
        <Link href="/" className={solidButtonClasses}>
          Back to home
        </Link>
      </div>
    </main>
  );
}
