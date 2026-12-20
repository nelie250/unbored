"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { SparklesIcon } from "@/components/Icons";

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/pick", label: "Help me pick" },
  { href: "/saved", label: "Saved" },
  { href: "/history", label: "History" },
] as const;

function isCurrentPath(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

const baseLinkClasses =
  "relative inline-flex min-h-12 flex-col items-center justify-center gap-1 px-0 text-xs font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none";

/** Shared top navigation used on every page. */
export function SiteNav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/80 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <span
          aria-hidden="true"
          className="flex w-fit items-center gap-2 text-base font-bold tracking-tight text-ink"
        >
          <SparklesIcon className="h-6 w-6 text-primary" />
          Unbored
        </span>
        <nav
          aria-label="Main"
          className="flex flex-wrap items-center justify-end gap-3"
        >
          {NAV_ITEMS.map((item) => {
            const current = isCurrentPath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={`${baseLinkClasses} ${
                  current ? "text-ink" : "text-muted hover:text-ink"
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`h-1 w-4 rounded-full ${
                    current ? "bg-primary" : "bg-transparent"
                  }`}
                />
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
