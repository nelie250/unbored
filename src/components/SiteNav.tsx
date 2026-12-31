"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";

import {
  BookmarkIcon,
  ClockIcon,
  GearIcon,
  GamepadIcon,
  HomeIcon,
  PlayIcon,
  SlidersIcon,
  SparklesIcon,
} from "@/components/Icons";
import { Logo } from "@/components/Logo";
import { useGamesInProgress } from "@/hooks/useGamesInProgress";
import { useSavedActivities } from "@/hooks/useSavedActivities";
import { CONTINUE_HREF } from "@/lib/links";

/**
 * `short` is what the bottom bar shows; it must be part of the label. `tone` is
 * the colour of the icon's tile in the sidebar.
 */
const NAV_ITEMS = [
  { href: "/", label: "Home", short: "Home", Icon: HomeIcon, tone: "help" },
  {
    href: "/pick",
    label: "Help me pick",
    short: "Pick",
    Icon: SlidersIcon,
    tone: "create",
  },
  {
    href: "/play",
    label: "Play",
    short: "Play",
    Icon: GamepadIcon,
    tone: "explore",
  },
  {
    href: "/saved",
    label: "Saved",
    short: "Saved",
    Icon: BookmarkIcon,
    tone: "connect",
  },
  {
    href: "/history",
    label: "History",
    short: "History",
    Icon: ClockIcon,
    tone: "relax",
  },
] as const;

/** In the sidebar, "My stuff" starts here. */
const FIRST_OWN_PAGE = "/saved";

function isCurrentPath(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

const focusClasses =
  "focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none max-lg:focus-visible:ring-inset lg:focus-visible:ring-offset-2 lg:focus-visible:ring-offset-canvas";

/** One row of the sidebar. */
const rowClasses =
  "lg:h-12 lg:w-full lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:border-[2.5px] lg:px-1.5 lg:text-base";

const currentRowClasses =
  "lg:border-outline lg:bg-paper lg:font-extrabold lg:text-paper-ink lg:shadow-hard-sm";
const otherRowClasses =
  "lg:border-transparent lg:font-semibold lg:text-ink lg:hover:bg-ink/10";

const linkClasses = `relative flex h-[62.5px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-xs whitespace-nowrap transition-colors duration-150 motion-reduce:transition-none sm:inline-flex sm:h-12 sm:flex-none sm:flex-row sm:text-sm ${rowClasses} ${focusClasses}`;

/**
 * In the sidebar the words only show while it is open. They are always there
 * for screen readers.
 */
const wordClasses =
  "lg:opacity-0 lg:transition-opacity motion-reduce:transition-none! lg:duration-200 unfolded:opacity-100 unfolded:delay-250 unfolded:duration-350";

/** On phones only the current tab has a tile; in the sidebar every page has. */
const tileClasses =
  "flex h-8 w-11 shrink-0 items-center justify-center rounded-[10px] border-2 lg:w-8 lg:border-outline lg:bg-tone lg:text-tone-ink";

/**
 * Main navigation on every page: a sidebar of icons on a desktop, which slides
 * open on hover and for the keyboard, a row at the top on
 * smaller screens, and on phones a tab bar fixed to the bottom. `--sidebar` and
 * `--tab-bar` in globals.css keep the page clear of it.
 */
export function SiteNav() {
  const pathname = usePathname();
  // What the row on Home is about, so without it there is nothing to go to.
  const games = useGamesInProgress();
  const { savedIds } = useSavedActivities();
  const hasUnfinished = games.length > 0 || savedIds.length > 0;
  const onSettings = isCurrentPath(pathname, "/settings");

  return (
    <header
      // Lets globals.css hide the background and footer on Unwind only.
      data-unwind={isCurrentPath(pathname, "/unwind") ? "" : undefined}
      // Lets globals.css keep the footer as narrow as the page there.
      data-narrow={onSettings ? "" : undefined}
      className="site-nav fixed inset-x-0 bottom-0 z-40 border-t-[2.5px] border-outline bg-canvas pb-(--below-tabs) motion-reduce:transition-none! sm:sticky sm:top-0 sm:bottom-auto sm:border-t-0 sm:border-b-[2.5px] sm:pb-0 lg:fixed lg:right-auto lg:bottom-0 lg:w-(--sidebar) lg:[scrollbar-width:none] lg:overflow-x-hidden lg:overflow-y-auto lg:border-r-[2.5px] lg:border-b-0 lg:transition-[width] lg:duration-300 lg:ease-in-out lg:forest unfolded:w-60 unfolded:delay-100 unfolded:duration-500"
    >
      <div className="mx-auto flex w-full max-w-280 items-center justify-between gap-3 px-1 sm:h-[62.5px] sm:px-6 lg:h-auto lg:min-h-full lg:flex-col lg:items-stretch lg:justify-start lg:gap-6 lg:px-3 lg:pt-6 lg:pb-4">
        <span
          aria-hidden="true"
          className="hidden w-fit items-center gap-3 font-display text-xl font-extrabold tracking-tight text-ink sm:flex lg:px-1.5 lg:text-2xl"
        >
          <span className="flex h-9 w-9 -rotate-6 items-center justify-center rounded-[10px] border-2 border-outline bg-action text-on-action shadow-hard-sm">
            <SparklesIcon className="h-6 w-6" />
          </span>
          <span className={wordClasses}>
            <Logo />
          </span>
        </span>
        <nav
          aria-label="Main"
          className="flex w-full items-center sm:w-auto sm:justify-end sm:gap-6 lg:flex-1 lg:flex-col lg:items-stretch lg:justify-start lg:gap-1"
        >
          {NAV_ITEMS.map(({ href, label, short, Icon, tone }) => {
            const current = isCurrentPath(pathname, href);
            return (
              <Fragment key={href}>
                {href === FIRST_OWN_PAGE ? (
                  <p className="relative hidden px-1.5 pt-5 pb-1 font-mono text-xs font-bold tracking-widest whitespace-nowrap text-label uppercase lg:block">
                    <span className={wordClasses}>My stuff</span>
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-1.5 top-1/2 h-0.5 bg-line motion-reduce:transition-none! lg:transition-opacity lg:duration-300 unfolded:opacity-0"
                    />
                  </p>
                ) : null}
                {href === FIRST_OWN_PAGE && hasUnfinished ? (
                  // A row on Home, so it is never the current page.
                  <Link
                    href={CONTINUE_HREF}
                    className={`${linkClasses} hidden! lg:flex! ${otherRowClasses}`}
                  >
                    <span data-tone="learn" className={tileClasses}>
                      <PlayIcon className="h-5 w-5" />
                    </span>
                    <span className={wordClasses}>Continue</span>
                  </Link>
                ) : null}
                <Link
                  href={href}
                  aria-label={label}
                  aria-current={current ? "page" : undefined}
                  className={`${linkClasses} ${
                    current
                      ? `font-bold text-ink ${currentRowClasses}`
                      : `font-semibold text-muted hover:text-ink sm:font-medium ${otherRowClasses}`
                  }`}
                >
                  <span
                    data-tone={tone}
                    className={`${tileClasses} sm:hidden lg:flex ${
                      current
                        ? "border-outline bg-tone text-tone-ink max-sm:shadow-hard-sm"
                        : "border-transparent"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="sm:hidden">{short}</span>
                  <span className={`hidden sm:inline ${wordClasses}`}>
                    {label}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-1 hidden h-1 w-4 rounded-full sm:block lg:hidden ${
                      current ? "bg-primary" : ""
                    }`}
                  />
                </Link>
              </Fragment>
            );
          })}
          {/* Phones have no room for a sixth tab: History links to it there.
              The sidebar has room for the word. */}
          <Link
            href="/settings"
            aria-label="Settings"
            aria-current={onSettings ? "page" : undefined}
            className={`relative hidden h-12 w-12 shrink-0 items-center justify-center rounded-lg transition-colors duration-150 motion-reduce:transition-none sm:-mx-3 sm:inline-flex lg:mx-0 lg:mt-auto ${rowClasses} ${focusClasses} ${onSettings ? `text-ink ${currentRowClasses}` : `text-muted hover:text-ink ${otherRowClasses}`}`}
          >
            <span className="flex shrink-0 items-center justify-center lg:h-8 lg:w-8 lg:rounded-[10px] lg:border-2 lg:border-outline lg:bg-sand lg:text-tone-ink">
              <GearIcon className="h-6 w-6 lg:h-5 lg:w-5" />
            </span>
            <span className={`hidden lg:inline ${wordClasses}`}>Settings</span>
            <span
              aria-hidden="true"
              className={`absolute bottom-1 h-1 w-4 rounded-full lg:hidden ${
                onSettings ? "bg-primary" : ""
              }`}
            />
          </Link>
        </nav>
      </div>
    </header>
  );
}
