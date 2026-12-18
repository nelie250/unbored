import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CATEGORY_LABELS } from "@/components/ActivityCard";
import { HomeScreen } from "@/components/HomeScreen";
import { activities } from "@/data/activities";
import { SAVED_ACTIVITY_IDS_KEY } from "@/lib/storage";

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

function activityFromTitle(title: string | null) {
  const activity = activities.find((item) => item.title === title);
  if (!activity) {
    throw new Error(`No activity found with title "${title}"`);
  }
  return activity;
}

function shownTitle(): string | null {
  return screen.getByRole("heading", { level: 2 }).textContent;
}

beforeEach(() => {
  localStorage.clear();
});

describe("HomeScreen", () => {
  it("shows the app name, tagline, and both actions", () => {
    render(<HomeScreen />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Unbored" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Stop scrolling, start something."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Surprise me" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Help me pick" })).toHaveAttribute(
      "href",
      "/pick",
    );
    expect(
      screen.queryByRole("button", { name: "Skip" }),
    ).not.toBeInTheDocument();
  });

  it('shows an activity in the polite live region when "Surprise me" is clicked', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);

    const region = screen.getByRole("region", { name: "Suggested activity" });
    expect(region).toHaveAttribute("aria-live", "polite");

    await user.click(screen.getByRole("button", { name: "Surprise me" }));

    const heading = screen.getByRole("heading", { level: 2 });
    const activity = activityFromTitle(heading.textContent);

    expect(region).toContainElement(heading);
    expect(screen.getByText(activity.description)).toBeInTheDocument();
    expect(screen.getByText(`${activity.minutes} min`)).toBeInTheDocument();
    expect(
      screen.getByText(CATEGORY_LABELS[activity.category]),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Let's do it" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Skip" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it('changes the activity when "Skip" is clicked', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);

    await user.click(screen.getByRole("button", { name: "Surprise me" }));
    const first = shownTitle();

    await user.click(screen.getByRole("button", { name: "Skip" }));
    const second = shownTitle();

    expect(first).not.toBeNull();
    expect(second).not.toBe(first);
  });

  it("never repeats any of the last 5 activities", async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);

    await user.click(screen.getByRole("button", { name: "Surprise me" }));
    const shown = [shownTitle()];

    for (let i = 0; i < 5; i += 1) {
      await user.click(screen.getByRole("button", { name: "Skip" }));
      shown.push(shownTitle());
    }

    expect(new Set(shown).size).toBe(shown.length);
  });

  it("opens with a friendly hint before any activity is picked", () => {
    render(<HomeScreen />);

    expect(
      screen.getByText(
        "Press Surprise me and we will hand you something to do.",
      ),
    ).toBeInTheDocument();
  });

  it("walks through accept, cancel and done", async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);

    await user.click(screen.getByRole("button", { name: "Surprise me" }));
    const first = shownTitle();

    await user.click(screen.getByRole("button", { name: "Let's do it" }));

    expect(screen.getByText("In progress")).toBeInTheDocument();
    expect(document.querySelector("time")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "I did it" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Skip" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Let's do it" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByText("In progress")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Let's do it" }),
    ).toBeInTheDocument();
    expect(shownTitle()).toBe(first);

    await user.click(screen.getByRole("button", { name: "Let's do it" }));
    await user.click(screen.getByRole("button", { name: "I did it" }));

    expect(screen.getByText("Nice! You did it.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Show me another" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "I did it" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show me another" }));

    expect(shownTitle()).not.toBe(first);
    expect(screen.queryByText("Nice! You did it.")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Let's do it" }),
    ).toBeInTheDocument();
  });

  it("toggles Save with aria-pressed and stores the activity id", async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);

    await user.click(screen.getByRole("button", { name: "Surprise me" }));
    const activity = activityFromTitle(shownTitle());
    const save = screen.getByRole("button", { name: "Save" });

    await user.click(save);
    expect(save).toHaveAttribute("aria-pressed", "true");
    expect(
      JSON.parse(localStorage.getItem(SAVED_ACTIVITY_IDS_KEY) ?? "[]"),
    ).toEqual([activity.id]);

    await user.click(save);
    expect(save).toHaveAttribute("aria-pressed", "false");
    expect(
      JSON.parse(localStorage.getItem(SAVED_ACTIVITY_IDS_KEY) ?? "[]"),
    ).toEqual([]);
  });
});
