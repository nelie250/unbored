import Link from "next/link";

import { primaryActionClasses } from "@/components/ui";

/** What Saved and History show before there is anything in them. */
export function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-start gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-1">
      <p className="text-base leading-relaxed text-muted">{message}</p>
      <Link href="/" className={primaryActionClasses}>
        Surprise me
      </Link>
    </div>
  );
}
