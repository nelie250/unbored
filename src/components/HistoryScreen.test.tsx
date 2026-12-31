import { fireEvent, render, screen, within } from "@testing-library/react";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HistoryScreen } from "@/components/HistoryScreen";
import { activities } from "@/data/activities";
import { readHistory, writeHistory } from "@/lib/storage";
import type { HistoryEntry } from "@/types/history";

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

const TODAY = new Date(2026, 11, 18, 12, 0, 0);

function makeEntry(
  id: string,
  activityId: string,
  date: Date,
  minutesSpent: number,
  finishedEarly = false,
): HistoryEntry {
  return {
    id,
    activityId,
    completedAt: date.toISOString(),
    minutesSpent,
    finishedEarly,
  };
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(TODAY);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("HistoryScreen", () => {
  it("groups entries by day with Today, Yesterday and dates", () => {
    writeHistory([
      makeEntry(
        "older",
        activities[3].id,
        new Date(2026, 11, 15, 8, 0, 0),
        10,
        true,
      ),
      makeEntry(
        "today-morning",
        activities[0].id,
        new Date(2026, 11, 18, 9, 0, 0),
        5,
      ),
      makeEntry(
        "yesterday",
        activities[2].id,
        new Date(2026, 11, 17, 18, 0, 0),
        30,
      ),
      makeEntry(
        "today-afternoon",
        activities[1].id,
        new Date(2026, 11, 18, 15, 0, 0),
        15,
      ),
    ]);

    render(<HistoryScreen />);

    expect(
      screen
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual(["Today", "Yesterday", "15 December 2026"]);

    const today = screen.getByRole("region", { name: "Today" });
    const todayItems = within(today).getAllByRole("listitem");
    expect(todayItems).toHaveLength(2);
    expect(
      within(todayItems[0]).getByText(activities[1].title),
    ).toBeInTheDocument();
    expect(within(todayItems[0]).getByText("15 min")).toBeInTheDocument();
    expect(
      within(todayItems[1]).getByText(activities[0].title),
    ).toBeInTheDocument();
    expect(within(todayItems[1]).getByText("5 min")).toBeInTheDocument();
    expect(
      within(today).queryByText(activities[2].title),
    ).not.toBeInTheDocument();

    const yesterday = screen.getByRole("region", { name: "Yesterday" });
    expect(
      within(yesterday).getByText(activities[2].title),
    ).toBeInTheDocument();
    expect(within(yesterday).getByText("30 min")).toBeInTheDocument();

    const older = screen.getByRole("region", { name: "15 December 2026" });
    expect(within(older).getByText(activities[3].title)).toBeInTheDocument();
    expect(within(older).getByText("10 min")).toBeInTheDocument();
    expect(within(older).getByText("Finished early")).toBeInTheDocument();

    expect(screen.getByText("4 activities completed")).toBeInTheDocument();
  });

  it("shows finished games beside entries from before they were recorded", () => {
    const at = new Date(2026, 11, 18, 9, 0, 0);
    const old = makeEntry("old", activities[0].id, at, 5, true);
    const game: HistoryEntry = {
      ...makeEntry("game", "goodnight-windows", at, 3),
      play: {
        game: "goodnightWindows",
        level: "hard",
        result: { moves: 9, par: 7, hints: 0, timeMs: 180_000 },
      },
    };
    const unreadable = makeEntry("unreadable", "tile-slide", at, 2);
    writeHistory([old, game, unreadable]);

    render(<HistoryScreen />);

    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      `${activities[0].title}5\u00a0minFinished early`,
      "Goodnight Windows · Hard · 2\u00a0over\u00a0par3\u00a0min",
      "Tile Slide2\u00a0min",
    ]);
    expect(screen.getByText("3 activities completed")).toBeInTheDocument();
  });

  it("shows an empty state that links to Surprise me", () => {
    render(<HistoryScreen />);

    expect(
      screen.getByText(
        "Nothing here yet. Finish an activity or a game and it will show up here.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Surprise me" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(
      screen.queryByRole("button", { name: "Clear history" }),
    ).not.toBeInTheDocument();
  });

  it("asks for confirmation and keeps history when Cancel is clicked", () => {
    writeHistory([
      makeEntry("today", activities[0].id, new Date(2026, 11, 18, 9, 0, 0), 5),
    ]);
    render(<HistoryScreen />);

    const trigger = screen.getByRole("button", { name: "Clear history" });
    trigger.focus();
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Clear history?" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(
      within(dialog).getByText(
        "This removes all completed activities from this device. This can't be undone.",
      ),
    ).toBeInTheDocument();

    const cancel = within(dialog).getByRole("button", { name: "Cancel" });
    expect(cancel).toHaveFocus();

    fireEvent.click(cancel);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText(activities[0].title)).toBeInTheDocument();
    expect(readHistory()).toHaveLength(1);
    expect(trigger).toHaveFocus();
  });

  it("clears history after confirming and shows the empty state", () => {
    writeHistory([
      makeEntry("a", activities[0].id, new Date(2026, 11, 18, 9, 0, 0), 5),
      makeEntry("b", activities[1].id, new Date(2026, 11, 17, 9, 0, 0), 15),
    ]);
    render(<HistoryScreen />);

    fireEvent.click(screen.getByRole("button", { name: "Clear history" }));
    const dialog = screen.getByRole("dialog", { name: "Clear history?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Clear all" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getByText(
        "Nothing here yet. Finish an activity or a game and it will show up here.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Surprise me" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(readHistory()).toEqual([]);
  });

  it("closes the confirmation dialog on Escape without clearing", () => {
    writeHistory([
      makeEntry("a", activities[0].id, new Date(2026, 11, 18, 9, 0, 0), 5),
    ]);
    render(<HistoryScreen />);

    fireEvent.click(screen.getByRole("button", { name: "Clear history" }));
    expect(
      screen.getByRole("dialog", { name: "Clear history?" }),
    ).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText(activities[0].title)).toBeInTheDocument();
    expect(readHistory()).toHaveLength(1);
  });
});
