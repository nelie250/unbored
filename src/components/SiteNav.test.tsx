import { render, screen } from "@testing-library/react";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SiteNav } from "@/components/SiteNav";

const nav = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
}));

vi.mock("next/link", () => ({
  default: function MockLink({
    href,
    children,
    ...rest
  }: AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    children: ReactNode;
  }) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  },
}));

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Help me pick", href: "/pick" },
  { label: "Play", href: "/play" },
  { label: "Saved", href: "/saved" },
  { label: "History", href: "/history" },
  { label: "Settings", href: "/settings" },
] as const;

beforeEach(() => {
  nav.pathname = "/";
});

describe("SiteNav", () => {
  it("renders the main links and Settings in a labelled navigation landmark", () => {
    render(<SiteNav />);

    const navigation = screen.getByRole("navigation", { name: "Main" });
    expect(navigation).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(6);

    for (const item of NAV_LINKS) {
      expect(screen.getByRole("link", { name: item.label })).toHaveAttribute(
        "href",
        item.href,
      );
    }
  });

  it.each([
    ["/", "Home"],
    ["/pick", "Help me pick"],
    ["/play", "Play"],
    ["/play/memory-match", "Play"],
    ["/saved", "Saved"],
    ["/history", "History"],
    ["/settings", "Settings"],
  ])("marks %s as the current page", (pathname, currentLabel) => {
    nav.pathname = pathname;
    render(<SiteNav />);

    for (const item of NAV_LINKS) {
      const link = screen.getByRole("link", { name: item.label });
      if (item.label === currentLabel) {
        expect(link).toHaveAttribute("aria-current", "page");
      } else {
        expect(link).not.toHaveAttribute("aria-current");
      }
    }
  });

  it("marks the nav on Unwind only, for the page-wide styles", () => {
    nav.pathname = "/unwind";
    const { rerender } = render(<SiteNav />);
    expect(screen.getByRole("banner")).toHaveAttribute("data-unwind");

    nav.pathname = "/";
    rerender(<SiteNav />);
    expect(screen.getByRole("banner")).not.toHaveAttribute("data-unwind");
  });

  it("keeps the section current on nested paths", () => {
    nav.pathname = "/history/2026";
    render(<SiteNav />);

    expect(screen.getByRole("link", { name: "History" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute(
      "aria-current",
    );
  });
});
