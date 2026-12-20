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
  "inline-flex min-h-10 items-center justify-center rounded-full px-3 text-sm font-medium transition-all duration-150 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-50 focus-visible:outline-none motion-reduce:transition-none";

/** Shared top navigation used on every page. */
export function SiteNav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/60 bg-stone-50/70 shadow-sm shadow-stone-900/[0.03] backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-1 px-4 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6">
        <span
          aria-hidden="true"
          className="flex w-fit items-center gap-2 px-1 pt-1 text-sm font-semibold tracking-tight text-stone-900 sm:pt-0"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-teal-800 text-white shadow-sm ring-1 shadow-teal-800/30 ring-teal-900/10">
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
                    ? "bg-gradient-to-b from-teal-700 to-teal-800 text-white shadow-sm shadow-teal-900/25"
                    : "text-stone-600 hover:bg-white/70 hover:text-stone-950"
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
