import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CATEGORY_LABELS } from "@/components/ActivityCard";
import { SavedScreen } from "@/components/SavedScreen";
import { activities } from "@/data/activities";
import {
  readHistory,
  readSavedActivityIds,
  writeSavedActivityIds,
} from "@/lib/storage";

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

const [first, second, third] = activities;
const EMPTY_TEXT =
  "Nothing saved yet. Tap Save on any suggestion to keep it here.";

beforeEach(() => {
  localStorage.clear();
});

describe("SavedScreen", () => {
  it("lists saved activities newest saved first with their details", () => {
    writeSavedActivityIds([first.id, second.id, third.id]);
    render(<SavedScreen />);

    const headings = screen.getAllByRole("heading", { level: 2 });
    expect(headings.map((heading) => heading.textContent)).toEqual([
      third.title,
      second.title,
      first.title,
    ]);

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(3);
    const newest = items[0];
    expect(within(newest).getByText(third.title)).toBeInTheDocument();
    expect(
      within(newest).getByText(CATEGORY_LABELS[third.category]),
    ).toBeInTheDocument();
    expect(
      within(newest).getByText(`${third.minutes} min`),
    ).toBeInTheDocument();
    expect(within(newest).getByText(third.description)).toBeInTheDocument();
    expect(
      within(newest).getByRole("button", { name: "Do it now" }),
    ).toBeInTheDocument();
    expect(
      within(newest).getByRole("button", { name: "Remove" }),
    ).toBeInTheDocument();
  });

  it("opens a saved activity in ActivityCard and records history when done", async () => {
    const user = userEvent.setup();
    writeSavedActivityIds([first.id]);
    render(<SavedScreen />);

    await user.click(screen.getByRole("button", { name: "Do it now" }));

    expect(
      screen.getByRole("heading", { level: 2, name: first.title }),
    ).toBeInTheDocument();
    // Only rows in the saved list have a Remove button.
    expect(
      screen.queryByRole("button", { name: "Remove" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Back to saved" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Let's do it" }));

    expect(screen.getByText("In progress")).toBeInTheDocument();
    expect(document.querySelector("time")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "I did it" }));

    expect(
      screen.getByText("Nice! Your streak has started."),
    ).toBeInTheDocument();
    const entries = readHistory();
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      activityId: first.id,
      minutesSpent: 1,
      finishedEarly: true,
    });

    await user.click(screen.getByRole("button", { name: "Show me another" }));

    expect(
      screen.getByRole("heading", { level: 2, name: first.title }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Do it now" }),
    ).toBeInTheDocument();
  });

  it("returns to the saved list with Back to saved", async () => {
    const user = userEvent.setup();
    writeSavedActivityIds([first.id]);
    render(<SavedScreen />);

    await user.click(screen.getByRole("button", { name: "Do it now" }));
    expect(
      screen.queryByRole("button", { name: "Do it now" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Back to saved" }));

    expect(screen.getByRole("listitem")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Do it now" }),
    ).toBeInTheDocument();
  });

  it("unsaves an activity when Remove is clicked", async () => {
    const user = userEvent.setup();
    writeSavedActivityIds([first.id, second.id]);
    render(<SavedScreen />);

    const secondTitle = screen.getByRole("heading", {
      level: 2,
      name: second.title,
    });
    const secondItem = secondTitle.closest("li");
    if (!secondItem) {
      throw new Error("Expected the saved activity to be inside a list item");
    }

    await user.click(
      within(secondItem).getByRole("button", { name: "Remove" }),
    );

    expect(screen.queryByText(second.title)).not.toBeInTheDocument();
    expect(screen.getByText(first.title)).toBeInTheDocument();
    expect(readSavedActivityIds()).toEqual([first.id]);

    await user.click(screen.getByRole("button", { name: "Remove" }));

    expect(screen.getByText(EMPTY_TEXT)).toBeInTheDocument();
    expect(readSavedActivityIds()).toEqual([]);
  });

  it("skips unknown saved ids quietly and cleans them out of storage", () => {
    writeSavedActivityIds([first.id, "gone-activity", second.id]);
    render(<SavedScreen />);

    expect(
      screen
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual([second.title, first.title]);
    expect(screen.queryByText("gone-activity")).not.toBeInTheDocument();
    expect(readSavedActivityIds()).toEqual([first.id, second.id]);
  });

  it("shows the empty state and clears storage when every saved id is unknown", () => {
    writeSavedActivityIds(["ghost-one", "ghost-two"]);
    render(<SavedScreen />);

    expect(screen.getByText(EMPTY_TEXT)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Surprise me" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(readSavedActivityIds()).toEqual([]);
  });

  it("shows the empty state with a link to Surprise me", () => {
    render(<SavedScreen />);

    expect(screen.getByText(EMPTY_TEXT)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Surprise me" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(
      screen.queryByRole("button", { name: "Do it now" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Remove" }),
    ).not.toBeInTheDocument();
  });

  it("keeps focus when opening, closing and removing", async () => {
    const user = userEvent.setup();
    writeSavedActivityIds([first.id, second.id]);
    render(<SavedScreen />);
    expect(document.body).toHaveFocus();
    const title = (name: string) =>
      screen.getByRole("heading", { level: 2, name });

    // Newest first, so the last row is the first activity.
    await user.click(screen.getAllByRole("button", { name: "Do it now" })[1]);
    expect(title(first.title)).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Back to saved" }));
    expect(title(first.title)).toHaveFocus();

    await user.click(screen.getAllByRole("button", { name: "Remove" })[0]);
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();

    // Unsaving inside the card means there is no row to go back to.
    await user.click(screen.getByRole("button", { name: "Do it now" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.click(screen.getByRole("button", { name: "Back to saved" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  });
});
