import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ActivityCard } from "@/components/ActivityCard";
import { activities } from "@/data/activities";
import {
  HISTORY_KEY,
  SAVED_ACTIVITY_IDS_KEY,
  readHistory,
  readSavedActivityIds,
  writeHistory,
} from "@/lib/storage";
import type { Activity } from "@/types/activity";
import type { HistoryEntry } from "@/types/history";

const activity = activities[0];
const timedActivity = { ...activity, minutes: 5 };
const ORIGINAL_TITLE = "Unbored — stop scrolling, start something";

function storedEntry(id: string, date: Date): HistoryEntry {
  return {
    id,
    activityId: activity.id,
    completedAt: date.toISOString(),
    minutesSpent: 5,
    finishedEarly: false,
  };
}

beforeEach(() => {
  localStorage.clear();
  document.title = ORIGINAL_TITLE;
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.title = ORIGINAL_TITLE;
});

describe("ActivityCard", () => {
  it("shows the activity with accept, skip and save actions", () => {
    const onAnother = vi.fn();
    render(<ActivityCard activity={activity} onAnother={onAnother} />);

    expect(
      screen.getByRole("heading", { level: 2, name: activity.title }),
    ).toBeInTheDocument();
    expect(screen.getByText(activity.description)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Let's do it" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Skip" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("calls onAnother when Skip is clicked", async () => {
    const user = userEvent.setup();
    const onAnother = vi.fn();
    render(<ActivityCard activity={activity} onAnother={onAnother} />);

    await user.click(screen.getByRole("button", { name: "Skip" }));

    expect(onAnother).toHaveBeenCalledTimes(1);
  });

  it("starts a visible, labelled countdown on accept", async () => {
    const user = userEvent.setup();
    const onAnother = vi.fn();
    render(<ActivityCard activity={timedActivity} onAnother={onAnother} />);

    await user.click(screen.getByRole("button", { name: "Let's do it" }));

    expect(screen.getByText("In progress")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "I did it" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Let's do it" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Skip" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Save" }),
    ).not.toBeInTheDocument();

    const time = screen.getByText("05:00");
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute("aria-label", "5 minutes remaining");
    expect(time).toHaveAttribute("datetime", "PT5M0S");
    expect(time.closest('[aria-live="off"]')).not.toBeNull();

    const progressbar = screen.getByRole("progressbar", {
      name: "Time remaining",
    });
    expect(progressbar).toHaveAttribute("aria-valuenow", "100");
    expect(progressbar.firstElementChild?.className).toContain(
      "motion-reduce:transition-none",
    );

    expect(document.title).toBe("05:00 · Unbored");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Timer started: 5 minutes.",
    );
    expect(onAnother).not.toHaveBeenCalled();
  });

  it("returns to suggested on Cancel without changing the activity", async () => {
    const user = userEvent.setup();
    render(<ActivityCard activity={timedActivity} onAnother={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Let's do it" }));
    expect(document.title).toBe("05:00 · Unbored");
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByText("In progress")).not.toBeInTheDocument();
    expect(screen.getByText(timedActivity.title)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Let's do it" }),
    ).toBeInTheDocument();
    expect(document.querySelector("time")).toBeNull();
    expect(document.title).toBe(ORIGINAL_TITLE);
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("runs accept → pause → resume → time's up → add 5 minutes → I did it", () => {
    vi.useFakeTimers();
    const onAnother = vi.fn();
    render(<ActivityCard activity={timedActivity} onAnother={onAnother} />);

    const status = () => screen.getByRole("status");
    expect(status()).toHaveTextContent("");

    fireEvent.click(screen.getByRole("button", { name: "Let's do it" }));
    expect(screen.getByText("05:00")).toBeInTheDocument();
    expect(status()).toHaveTextContent("Timer started: 5 minutes.");
    expect(document.title).toBe("05:00 · Unbored");

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText("04:59")).toBeInTheDocument();
    expect(screen.getByText("04:59")).toHaveAttribute(
      "aria-label",
      "4 minutes 59 seconds remaining",
    );
    expect(document.title).toBe("04:59 · Unbored");

    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.getByText("Paused")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Resume" })).toBeInTheDocument();
    expect(screen.queryByText("In progress")).not.toBeInTheDocument();
    expect(screen.getByText("04:59")).toBeInTheDocument();
    expect(status()).toHaveTextContent("Timer paused.");
    expect(document.title).toBe(ORIGINAL_TITLE);

    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(screen.getByText("04:59")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Resume" }));
    expect(screen.getByText("In progress")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
    expect(status()).toHaveTextContent("Timer resumed.");
    expect(document.title).toBe("04:59 · Unbored");

    act(() => {
      vi.advanceTimersByTime((4 * 60 + 59) * 1000);
    });

    expect(screen.getByText("Time's up! Did you do it?")).toBeInTheDocument();
    expect(screen.queryByText("04:59")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "I did it" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add 5 minutes" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Pause" }),
    ).not.toBeInTheDocument();
    expect(status()).toHaveTextContent("Time's up!");
    expect(document.title).toBe(ORIGINAL_TITLE);

    fireEvent.click(screen.getByRole("button", { name: "Add 5 minutes" }));
    expect(screen.getByText("05:00")).toBeInTheDocument();
    expect(status()).toHaveTextContent("Timer resumed with 5 more minutes.");
    expect(document.title).toBe("05:00 · Unbored");

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText("04:59")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "I did it" }));
    expect(
      screen.getByText("Nice! Your streak has started."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Show me another" }),
    ).toBeInTheDocument();
    expect(status()).toHaveTextContent("");
    expect(document.title).toBe(ORIGINAL_TITLE);
    expect(onAnother).not.toHaveBeenCalled();
  });

  it("records an early completion with elapsed minutes", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 18, 12, 0, 0));
    render(<ActivityCard activity={timedActivity} onAnother={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Let's do it" }));
    act(() => {
      vi.advanceTimersByTime(2 * 60_000);
    });
    fireEvent.click(screen.getByRole("button", { name: "I did it" }));

    const entries = readHistory();
    expect(entries).toHaveLength(1);
    expect(entries[0].id).toEqual(expect.any(String));
    expect(entries[0].id.length).toBeGreaterThan(0);
    expect(entries[0]).toMatchObject({
      activityId: timedActivity.id,
      completedAt: new Date(2026, 11, 18, 12, 2, 0).toISOString(),
      minutesSpent: 2,
      finishedEarly: true,
    });
    expect(localStorage.getItem(HISTORY_KEY)).not.toBeNull();
    expect(
      screen.getByText("Nice! Your streak has started."),
    ).toBeInTheDocument();
  });

  it("records the full duration when time ran out", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 18, 12, 0, 0));
    render(<ActivityCard activity={timedActivity} onAnother={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Let's do it" }));
    act(() => {
      vi.advanceTimersByTime(5 * 60_000);
    });
    expect(screen.getByText("Time's up! Did you do it?")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "I did it" }));

    const entries = readHistory();
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      activityId: timedActivity.id,
      minutesSpent: 5,
      finishedEarly: false,
    });
  });

  it("mentions the streak when a completion extends it to 4 days", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 18, 12, 0, 0));
    writeHistory([
      storedEntry("d1", new Date(2026, 11, 15, 18, 0, 0)),
      storedEntry("d2", new Date(2026, 11, 16, 18, 0, 0)),
      storedEntry("d3", new Date(2026, 11, 17, 18, 0, 0)),
    ]);
    render(<ActivityCard activity={timedActivity} onAnother={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Let's do it" }));
    fireEvent.click(screen.getByRole("button", { name: "I did it" }));

    expect(
      screen.getByText("Nice! That's 4 days in a row."),
    ).toBeInTheDocument();
    expect(readHistory()).toHaveLength(4);
  });

  it("keeps the plain done message when the streak does not go up", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 18, 12, 0, 0));
    writeHistory([
      storedEntry("d1", new Date(2026, 11, 15, 18, 0, 0)),
      storedEntry("d2", new Date(2026, 11, 16, 18, 0, 0)),
      storedEntry("d3", new Date(2026, 11, 17, 18, 0, 0)),
      storedEntry("today", new Date(2026, 11, 18, 9, 0, 0)),
    ]);
    render(<ActivityCard activity={timedActivity} onAnother={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Let's do it" }));
    fireEvent.click(screen.getByRole("button", { name: "I did it" }));

    expect(screen.getByText("Nice! You did it.")).toBeInTheDocument();
    expect(screen.queryByText(/in a row/)).not.toBeInTheDocument();
    expect(readHistory()).toHaveLength(5);
  });

  it("restores the tab title when unmounted while running", async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <ActivityCard activity={timedActivity} onAnother={vi.fn()} />,
    );

    await user.click(screen.getByRole("button", { name: "Let's do it" }));
    expect(document.title).toBe("05:00 · Unbored");

    unmount();

    expect(document.title).toBe(ORIGINAL_TITLE);
  });

  it('shows a friendly message and "Show me another" after I did it', async () => {
    const user = userEvent.setup();
    const onAnother = vi.fn();
    render(<ActivityCard activity={activity} onAnother={onAnother} />);

    await user.click(screen.getByRole("button", { name: "Let's do it" }));
    await user.click(screen.getByRole("button", { name: "I did it" }));

    expect(
      screen.getByText("Nice! Your streak has started."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Show me another" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "I did it" }),
    ).not.toBeInTheDocument();
    expect(onAnother).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Show me another" }));

    expect(onAnother).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Nice!/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Let's do it" }),
    ).toBeInTheDocument();
  });

  it("shows a confetti burst after tapping I did it", async () => {
    const user = userEvent.setup();
    render(<ActivityCard activity={activity} onAnother={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Let's do it" }));
    expect(screen.queryByTestId("confetti-burst")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "I did it" }));

    expect(screen.getByTestId("confetti-burst")).toBeInTheDocument();
  });

  it("does not show confetti when reduced motion is requested", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockReturnValue({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    );
    const user = userEvent.setup();
    render(<ActivityCard activity={activity} onAnother={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Let's do it" }));
    await user.click(screen.getByRole("button", { name: "I did it" }));

    expect(screen.queryByTestId("confetti-burst")).not.toBeInTheDocument();
  });

  it("renders extra actions next to the suggested actions only", async () => {
    const user = userEvent.setup();
    const onExtra = vi.fn();
    render(
      <ActivityCard
        activity={activity}
        onAnother={vi.fn()}
        extraActions={
          <button type="button" onClick={onExtra}>
            Change answers
          </button>
        }
      />,
    );

    await user.click(screen.getByRole("button", { name: "Change answers" }));
    expect(onExtra).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Let's do it" }));
    expect(
      screen.queryByRole("button", { name: "Change answers" }),
    ).not.toBeInTheDocument();
  });

  it("saves and unsaves the activity id, persisting across remounts", async () => {
    const user = userEvent.setup();
    const first = render(
      <ActivityCard activity={activity} onAnother={vi.fn()} />,
    );
    const save = screen.getByRole("button", { name: "Save" });
    expect(save.querySelector("[data-check]")).toBeNull();

    await user.click(save);
    expect(save).toHaveAttribute("aria-pressed", "true");
    expect(save.querySelector("[data-check]")).not.toBeNull();
    expect(readSavedActivityIds()).toEqual([activity.id]);
    expect(
      JSON.parse(localStorage.getItem(SAVED_ACTIVITY_IDS_KEY) ?? "[]"),
    ).toEqual([activity.id]);

    first.unmount();

    render(<ActivityCard activity={activity} onAnother={vi.fn()} />);
    const saveAgain = screen.getByRole("button", { name: "Save" });
    expect(saveAgain).toHaveAttribute("aria-pressed", "true");
    expect(saveAgain).toBePressed();

    await user.click(saveAgain);
    expect(saveAgain).toHaveAttribute("aria-pressed", "false");
    expect(readSavedActivityIds()).toEqual([]);
  });

  it("reads saved state from localStorage on remount for a different activity", async () => {
    const user = userEvent.setup();
    const other = activities[1];
    const first = render(
      <ActivityCard activity={activity} onAnother={vi.fn()} />,
    );

    await user.click(screen.getByRole("button", { name: "Save" }));
    first.unmount();

    render(<ActivityCard activity={other} onAnother={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(readSavedActivityIds()).toEqual([activity.id]);
  });

  it("renders unsaved on the server even when localStorage has saved ids", () => {
    localStorage.setItem(SAVED_ACTIVITY_IDS_KEY, JSON.stringify([activity.id]));

    const html = renderToString(
      <ActivityCard activity={activity} onAnother={() => undefined} />,
    );

    expect(html).toContain('aria-pressed="false"');
  });
});

describe("ActivityCard steps", () => {
  const steps = ["Find a pen.", "Draw a line.", "Sign your work."];
  const stepActivity: Activity = {
    ...activity,
    steps,
    tip: "Use a soft pencil.",
    place: "outside",
    energy: "high",
  };

  function stubWideScreen(isWide: boolean) {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: isWide && query.includes("min-width"),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
  }

  it.each([
    ["home", "low", "At home", "Low energy"],
    ["outside", "medium", "Outside", "Medium energy"],
    ["anywhere", "high", "Anywhere", "High energy"],
  ] as const)("shows chips for %s and %s", (place, energy, first, second) => {
    render(
      <ActivityCard
        activity={{ ...activity, place, energy }}
        onAnother={vi.fn()}
      />,
    );
    const chips = within(
      screen.getByRole("list", { name: "Place and energy" }),
    ).getAllByRole("listitem");
    expect(chips.map((chip) => chip.textContent)).toEqual([first, second]);
  });

  it("keeps the steps in a closed disclosure on small screens", async () => {
    stubWideScreen(false);
    const user = userEvent.setup();
    render(<ActivityCard activity={stepActivity} onAnother={vi.fn()} />);

    expect(screen.getByText(steps[0])).not.toBeVisible();
    await user.click(screen.getByText("What you'll do"));
    for (const step of steps) {
      expect(screen.getByText(step)).toBeVisible();
    }
  });

  it("lists the steps openly on wider screens", () => {
    stubWideScreen(true);
    render(<ActivityCard activity={stepActivity} onAnother={vi.fn()} />);

    expect(document.querySelector("details")).toBeNull();
    const items = within(
      screen.getByRole("list", { name: "What you'll do" }),
    ).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual(steps);
  });

  it("counts ticked steps and highlights I did it without finishing", async () => {
    const user = userEvent.setup();
    render(<ActivityCard activity={stepActivity} onAnother={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Let's do it" }));

    expect(
      within(screen.getByRole("list", { name: "Your steps" })).getAllByRole(
        "checkbox",
      ),
    ).toHaveLength(3);
    expect(screen.getByText("0 of 3 done")).toHaveAttribute(
      "aria-live",
      "polite",
    );
    const finish = () => screen.getByRole("button", { name: "I did it" });

    await user.click(screen.getByRole("checkbox", { name: steps[0] }));
    await user.click(screen.getByRole("checkbox", { name: steps[2] }));
    expect(screen.getByText("2 of 3 done")).toBeInTheDocument();
    expect(finish()).toHaveAttribute("data-ready", "false");

    await user.click(screen.getByRole("checkbox", { name: steps[1] }));
    expect(screen.getByText("3 of 3 done")).toBeInTheDocument();
    expect(finish()).toHaveAttribute("data-ready", "true");
    expect(screen.getByText("In progress")).toBeInTheDocument();
    expect(readHistory()).toEqual([]);

    await user.click(screen.getByRole("checkbox", { name: steps[1] }));
    expect(screen.getByText("2 of 3 done")).toBeInTheDocument();
    expect(finish()).toHaveAttribute("data-ready", "false");
  });

  it("keeps the ticks when time runs out", () => {
    vi.useFakeTimers();
    render(
      <ActivityCard
        activity={{ ...stepActivity, minutes: 5 }}
        onAnother={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Let's do it" }));
    fireEvent.click(screen.getByRole("checkbox", { name: steps[0] }));
    act(() => {
      vi.advanceTimersByTime(5 * 60 * 1000 + 1000);
    });

    expect(screen.getByText("Time's up! Did you do it?")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: steps[0] })).toBeChecked();
    expect(screen.getByText("1 of 3 done")).toBeInTheDocument();
  });

  it("starts with an empty checklist for a new activity", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <ActivityCard activity={stepActivity} onAnother={vi.fn()} />,
    );
    await user.click(screen.getByRole("button", { name: "Let's do it" }));
    await user.click(screen.getByRole("checkbox", { name: steps[0] }));
    await user.click(screen.getByRole("button", { name: "I did it" }));
    await user.click(screen.getByRole("button", { name: "Show me another" }));
    rerender(
      <ActivityCard
        activity={{ ...stepActivity, id: "another", steps: ["One.", "Two."] }}
        onAnother={vi.fn()}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Let's do it" }));

    expect(screen.getByText("0 of 2 done")).toBeInTheDocument();
    for (const checkbox of screen.getAllByRole("checkbox")) {
      expect(checkbox).not.toBeChecked();
    }
  });

  it("shows the tip only when there is one", async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <ActivityCard activity={stepActivity} onAnother={vi.fn()} />,
    );
    await user.click(screen.getByRole("button", { name: "Let's do it" }));
    expect(screen.getByText("Tip:").parentElement).toHaveTextContent(
      "Tip: Use a soft pencil.",
    );
    unmount();

    render(
      <ActivityCard
        activity={{ ...stepActivity, tip: undefined }}
        onAnother={vi.fn()}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Let's do it" }));
    expect(screen.queryByText("Tip:")).not.toBeInTheDocument();
  });

  it.each([
    ["an outside tip", { place: "outside" }, true],
    ["a safety tip at home", { place: "home", tipIsSafety: true }, true],
    ["an ordinary tip at home", { place: "home" }, false],
  ] as const)(
    "decides whether to show %s before accepting",
    async (_name, overrides, shownEarly) => {
      const user = userEvent.setup();
      render(
        <ActivityCard
          activity={{ ...stepActivity, ...overrides }}
          onAnother={vi.fn()}
        />,
      );
      expect(screen.queryAllByText("Tip:")).toHaveLength(shownEarly ? 1 : 0);

      await user.click(screen.getByRole("button", { name: "Let's do it" }));
      expect(screen.getAllByText("Tip:")).toHaveLength(1);
    },
  );
});

describe("ActivityCard keyboard focus", () => {
  const button = (name: string) => screen.getByRole("button", { name });

  async function press(user: ReturnType<typeof userEvent.setup>, name: string) {
    button(name).focus();
    await user.keyboard("{Enter}");
  }

  it("never drops focus while moving through the card", async () => {
    const user = userEvent.setup();
    render(<ActivityCard activity={activity} onAnother={vi.fn()} />);
    const title = screen.getByRole("heading", { level: 2 });
    expect(document.body).toHaveFocus();

    await press(user, "Let's do it");
    expect(screen.getByRole("heading", { name: "Your steps" })).toHaveFocus();
    await user.tab();
    expect(screen.getAllByRole("checkbox")[0]).toHaveFocus();

    await press(user, "Pause");
    expect(button("Resume")).toHaveFocus();

    await press(user, "Cancel");
    expect(button("Let's do it")).toHaveFocus();

    await press(user, "Let's do it");
    await press(user, "I did it");
    expect(
      screen.getByText("Nice! Your streak has started.").closest("p"),
    ).toHaveFocus();
    await user.tab();
    expect(button("Show me another")).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(title).toHaveFocus();

    await press(user, "Skip");
    expect(title).toHaveFocus();
  });

  it("focuses the title on mount only when asked to", () => {
    const { unmount } = render(
      <ActivityCard activity={activity} onAnother={vi.fn()} />,
    );
    expect(document.body).toHaveFocus();
    unmount();

    render(
      <ActivityCard activity={activity} onAnother={vi.fn()} focusOnMount />,
    );
    expect(screen.getByRole("heading", { level: 2 })).toHaveFocus();
  });

  function runOutOfTime(focused: string | null) {
    vi.useFakeTimers();
    render(<ActivityCard activity={timedActivity} onAnother={vi.fn()} />);
    fireEvent.click(button("Let's do it"));
    if (focused) {
      act(() => button(focused).focus());
    } else {
      act(() => screen.getAllByRole("checkbox")[0].focus());
    }
    act(() => {
      vi.advanceTimersByTime(5 * 60 * 1000 + 1000);
    });
    expect(screen.getByText("Time's up! Did you do it?")).toBeInTheDocument();
  }

  it("moves from Pause to I did it when time runs out, and back", () => {
    runOutOfTime("Pause");
    expect(button("I did it")).toHaveFocus();

    fireEvent.click(button("Add 5 minutes"));
    expect(button("Pause")).toHaveFocus();
  });

  it("leaves focus alone elsewhere when time runs out", () => {
    runOutOfTime(null);
    expect(screen.getAllByRole("checkbox")[0]).toHaveFocus();
  });

  it("keeps focus on I did it when time runs out", () => {
    runOutOfTime("I did it");
    expect(button("I did it")).toHaveFocus();
  });
});
