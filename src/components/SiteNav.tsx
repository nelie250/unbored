"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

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
  "inline-flex min-h-10 items-center justify-center rounded-lg px-2.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none";

/** Shared top navigation used on every page. */
export function SiteNav() {
  const pathname = usePathname();

  return (
    <header className="border-b border-stone-200 bg-white">
      <nav
        aria-label="Main"
        className="mx-auto flex w-full max-w-md flex-wrap items-center gap-1 px-4 py-2 sm:max-w-lg sm:px-6"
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
                  ? "bg-teal-50 text-teal-800"
                  : "text-stone-700 hover:bg-stone-100 hover:text-stone-900"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
