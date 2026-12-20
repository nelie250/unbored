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
  "inline-flex min-h-10 items-center justify-center rounded-full px-3 text-sm font-medium transition-transform duration-150 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none";

/** Shared top navigation used on every page. */
export function SiteNav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-line/50 bg-canvas/70 shadow-sm backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-1 px-4 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6">
        <span
          aria-hidden="true"
          className="flex w-fit items-center gap-2 px-1 pt-1 text-sm font-semibold tracking-tight text-ink sm:pt-0"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-brand-pink text-on-accent shadow-sm ring-1 ring-primary/20">
            <SparklesIcon className="h-4 w-4" />
          </span>
          Unbored
        </span>
        <nav
          aria-label="Main"
          className="-mx-1 flex flex-wrap items-center gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const current = isCurrentPath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={`${baseLinkClasses} ${
                  current
                    ? "bg-gradient-to-r from-primary to-brand-pink text-on-accent shadow-card"
                    : "text-muted hover:bg-surface/70 hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
