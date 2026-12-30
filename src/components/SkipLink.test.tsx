import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { SkipLink } from "@/components/SkipLink";
import { mainProps } from "@/components/ui";

it("points at the focusable main content", () => {
  render(
    <>
      <SkipLink />
      <main {...mainProps}>Content</main>
    </>,
  );
  const main = screen.getByRole("main");
  expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute(
    "href",
    `#${main.id}`,
  );
  expect(main).toHaveAttribute("tabindex", "-1");
});
