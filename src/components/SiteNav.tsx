"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { SparklesIcon } from "@/components/Icons";

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/pick", label: "Help me pick" },
  { href: "/play", label: "Play" },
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
  "relative inline-flex min-h-12 items-center justify-center text-sm whitespace-nowrap font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none motion-reduce:transition-none";

/** Shared top navigation used on every page. */
export function SiteNav() {
  const pathname = usePathname();

  return (
    <header
      // Lets globals.css hide the background and footer on Unwind only.
      data-unwind={isCurrentPath(pathname, "/unwind") ? "" : undefined}
      className="site-nav sticky top-0 z-40 border-b border-line bg-canvas/80 backdrop-blur-md"
    >
      <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <span
          aria-hidden="true"
          className="flex w-fit items-center gap-2 text-base font-bold tracking-tight text-ink"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-action text-on-action">
            <SparklesIcon className="h-6 w-6" />
          </span>
          <span className="hidden sm:inline">Unbored</span>
        </span>
        <nav
          aria-label="Main"
          className="flex items-center justify-end gap-2 sm:gap-6"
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
                  className={`absolute bottom-1 h-1 w-4 rounded-full ${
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
