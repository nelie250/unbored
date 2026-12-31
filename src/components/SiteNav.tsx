"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  BookmarkIcon,
  ClockIcon,
  GearIcon,
  GamepadIcon,
  HomeIcon,
  SlidersIcon,
  SparklesIcon,
} from "@/components/Icons";

/** `short` is what the bottom bar shows; it must be part of the label. */
const NAV_ITEMS = [
  { href: "/", label: "Home", short: "Home", Icon: HomeIcon },
  { href: "/pick", label: "Help me pick", short: "Pick", Icon: SlidersIcon },
  { href: "/play", label: "Play", short: "Play", Icon: GamepadIcon },
  { href: "/saved", label: "Saved", short: "Saved", Icon: BookmarkIcon },
  { href: "/history", label: "History", short: "History", Icon: ClockIcon },
] as const;

function isCurrentPath(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

const baseLinkClasses =
  "relative flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-xs whitespace-nowrap font-semibold sm:inline-flex sm:h-12 sm:flex-none sm:flex-row sm:text-sm sm:font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset focus-visible:outline-none sm:focus-visible:ring-offset-2 sm:focus-visible:ring-offset-canvas motion-reduce:transition-none";

/**
 * Main navigation on every page: a row at the top, or on phones a tab bar fixed
 * to the bottom. `--tab-bar` in globals.css keeps the page clear of it.
 */
export function SiteNav() {
  const pathname = usePathname();
  // Only the page and its footer get wider; the header is the same everywhere.
  const wide = ["/play", "/daily"].some((href) =>
    isCurrentPath(pathname, href),
  );

  return (
    <header
      // Lets globals.css hide the background and footer on Unwind only.
      data-unwind={isCurrentPath(pathname, "/unwind") ? "" : undefined}
      // Lets globals.css widen the footer with the page.
      data-wide={wide ? "" : undefined}
      className="site-nav fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas pb-(--below-tabs) sm:sticky sm:top-0 sm:bottom-auto sm:border-t-0 sm:border-b sm:bg-canvas/80 sm:pb-0 sm:backdrop-blur-md"
    >
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-1 sm:px-6 sm:py-2">
        <span
          aria-hidden="true"
          className="hidden w-fit items-center gap-2 text-base font-bold tracking-tight text-ink sm:flex"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-action text-on-action">
            <SparklesIcon className="h-6 w-6" />
          </span>
          <span>Unbored</span>
        </span>
        <nav
          aria-label="Main"
          className="flex w-full items-center sm:w-auto sm:justify-end sm:gap-6"
        >
          {NAV_ITEMS.map(({ href, label, short, Icon }) => {
            const current = isCurrentPath(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-label={label}
                aria-current={current ? "page" : undefined}
                className={`${baseLinkClasses} ${
                  current ? "text-ink" : "text-muted hover:text-ink"
                }`}
              >
                <Icon className="h-6 w-6 sm:hidden" />
                <span className="sm:hidden">{short}</span>
                <span className="hidden sm:inline">{label}</span>
                <span
                  aria-hidden="true"
                  className={`absolute top-0 h-1 w-8 rounded-full sm:top-auto sm:bottom-1 sm:w-4 ${
                    current ? "bg-primary" : "bg-transparent"
                  }`}
                />
              </Link>
            );
          })}
          {/* Phones have no room for a sixth tab: History links to it there. */}
          <Link
            href="/settings"
            aria-label="Settings"
            aria-current={
              isCurrentPath(pathname, "/settings") ? "page" : undefined
            }
            className="relative hidden h-12 w-12 items-center justify-center rounded-full text-muted transition-colors duration-150 hover:text-ink focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none focus-visible:ring-inset aria-[current=page]:text-ink motion-reduce:transition-none sm:-mx-3 sm:inline-flex"
          >
            <GearIcon className="h-6 w-6" />
            <span
              aria-hidden="true"
              className={`absolute bottom-1 h-1 w-4 rounded-full ${
                isCurrentPath(pathname, "/settings")
                  ? "bg-primary"
                  : "bg-transparent"
              }`}
            />
          </Link>
        </nav>
      </div>
    </header>
  );
}
