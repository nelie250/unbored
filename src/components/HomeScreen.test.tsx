import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CATEGORY_LABELS } from "@/components/ActivityCard";
import { HomeScreen } from "@/components/HomeScreen";
import { activities } from "@/data/activities";
import { seededRandom } from "@/lib/games/random";
import { createTileSlideGame } from "@/lib/games/tile-slide";
import {
  SAVED_ACTIVITY_IDS_KEY,
  writeCurrentGame,
  writeHistory,
} from "@/lib/storage";
import type { Activity } from "@/types/activity";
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

function activityFromTitle(title: string | null) {
  const activity = activities.find((item) => item.title === title);
  if (!activity) {
    throw new Error(`No activity found with title "${title}"`);
  }
  return activity;
}

function shownHeading() {
  const region = screen.getByRole("region", { name: "Suggested activity" });
  return within(region).getByRole("heading", { level: 2 });
}

function shownTitle(): string | null {
  return shownHeading().textContent;
}

function storedEntry(id: string, date: Date): HistoryEntry {
  return {
    id,
    activityId: activities[0].id,
    completedAt: date.toISOString(),
    minutesSpent: 5,
    finishedEarly: false,
  };
}

/** Makes "Surprise me" hand out this activity. */
function nextActivity(wanted: Activity | undefined) {
  const index = activities.findIndex((activity) => activity === wanted);
  vi.spyOn(Math, "random").mockReturnValue((index + 0.5) / activities.length);
}

beforeEach(() => {
  localStorage.clear();
  // Always the first activity not shown lately, and never a game.
  vi.spyOn(Math, "random").mockReturnValue(0);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("HomeScreen", () => {
  it("shows the app name, tagline, and both actions", () => {
    render(<HomeScreen />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Bored? Draw a card." }),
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
    expect(screen.getByRole("link", { name: "Unwind" })).toHaveAttribute(
      "href",
      "/unwind",
    );
    expect(
      screen.queryByRole("button", { name: "Skip" }),
    ).not.toBeInTheDocument();
  });

  it("hides the streak badge when there is no active streak", () => {
    render(<HomeScreen />);

    expect(screen.queryByText(/in a row/)).not.toBeInTheDocument();
    expect(screen.queryByText(/done today/)).not.toBeInTheDocument();
  });

  it("shows the active streak and how many were done today", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 18, 12, 0, 0));
    writeHistory([
      storedEntry("a", new Date(2026, 11, 16, 18, 0, 0)),
      storedEntry("b", new Date(2026, 11, 17, 18, 0, 0)),
      storedEntry("c", new Date(2026, 11, 18, 9, 0, 0)),
      storedEntry("d", new Date(2026, 11, 18, 10, 0, 0)),
    ]);

    render(<HomeScreen />);

    expect(screen.getByText(/^3\sdays in a row$/)).toBeInTheDocument();
    expect(screen.getByText("2 done today")).toBeInTheDocument();
  });

  it("shows games in progress and the last saved activity, or no row", () => {
    const { unmount } = render(<HomeScreen />);
    expect(
      screen.queryByRole("region", { name: "Pick up where you left off" }),
    ).not.toBeInTheDocument();
    unmount();

    const game = createTileSlideGame("easy", seededRandom("home"));
    writeCurrentGame("tileSlide", null, {
      state: { ...game, moves: 3 },
      elapsedMs: 65_000,
      started: true,
    });
    localStorage.setItem(
      SAVED_ACTIVITY_IDS_KEY,
      JSON.stringify([activities[1].id, activities[0].id]),
    );
    render(<HomeScreen />);

    const row = within(
      screen.getByRole("region", { name: "Pick up where you left off" }),
    );
    const links = row.getAllByRole("link");
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute("href", "/play/tile-slide");
    expect(links[0]).toHaveTextContent("Tile Slide");
    expect(links[0]).toHaveTextContent("Easy · 1:05");
    expect(links[1]).toHaveAttribute("href", "/saved");
    expect(links[1]).toHaveTextContent(activities[0].title);
  });

  it("hides the streak badge after a missed day", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 18, 12, 0, 0));
    writeHistory([storedEntry("a", new Date(2026, 11, 15, 18, 0, 0))]);

    render(<HomeScreen />);

    expect(screen.queryByText(/in a row/)).not.toBeInTheDocument();
    expect(screen.queryByText(/done today/)).not.toBeInTheDocument();
  });

  it('shows an activity in the polite live region when "Surprise me" is clicked', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);

    const region = screen.getByRole("region", { name: "Suggested activity" });
    expect(region).toHaveAttribute("aria-live", "polite");

    await user.click(screen.getByRole("button", { name: "Surprise me" }));

    const heading = shownHeading();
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

  it("links to the game instead of starting a timer", async () => {
    const user = userEvent.setup();
    const activity = activities.find((item) => item.play !== undefined);
    nextActivity(activity);
    render(<HomeScreen />);

    await user.click(screen.getByRole("button", { name: "Surprise me" }));

    expect(shownTitle()).toBe(activity?.title);
    expect(screen.getByRole("link", { name: "Play now" })).toHaveAttribute(
      "href",
      `/play/${activity?.play}`,
    );
    expect(
      screen.queryByRole("button", { name: "Let's do it" }),
    ).not.toBeInTheDocument();
    for (const name of ["Skip", "Save"]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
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
      screen.getByText("Press Surprise me or open a card."),
    ).toBeInTheDocument();
  });

  it.each(["click", "keyboard"])(
    "opens a card of the deck with its own activity by %s",
    async (how) => {
      const user = userEvent.setup();
      render(<HomeScreen />);

      const cards = screen.getAllByRole("button", { name: /^Open: / });
      expect(
        cards.map((card) =>
          activityFromTitle(card.getAttribute("aria-label")!.slice(6)),
        ),
      ).toHaveLength(3);
      // What can be seen is part of the name.
      for (const card of cards) {
        expect(card).toHaveTextContent(
          card.getAttribute("aria-label")!.slice("Open: ".length),
        );
      }

      const card = screen.getByRole("button", {
        name: "Open: Take five slow breaths",
      });
      if (how === "click") {
        await user.click(card);
      } else {
        card.focus();
        await user.keyboard("{Enter}");
      }

      expect(shownTitle()).toBe("Take five slow breaths");
      expect(shownHeading()).toHaveFocus();
      expect(
        screen.getByRole("button", { name: "Let's do it" }),
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /^Open: / }),
      ).not.toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Skip" }));
      expect(shownTitle()).not.toBe("Take five slow breaths");
    },
  );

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

    expect(
      screen.getByText("Nice! Your streak has started."),
    ).toBeInTheDocument();
    expect(screen.getByText(/^1\sday in a row$/)).toBeInTheDocument();
    expect(screen.getByText("1 done today")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Show me another" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "I did it" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show me another" }));

    expect(shownTitle()).not.toBe(first);
    expect(screen.queryByText(/Nice!/)).not.toBeInTheDocument();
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

  it("keeps focus on Surprise me, and moves it to the title on Skip", async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);

    await user.click(screen.getByRole("button", { name: "Surprise me" }));
    expect(screen.getByRole("button", { name: "Surprise me" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Skip" }));
    expect(shownHeading()).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Surprise me" }));
    expect(screen.getByRole("button", { name: "Surprise me" })).toHaveFocus();
  });
});
