import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ActivityCard } from "@/components/ActivityCard";
import { activities } from "@/data/activities";
import { SAVED_ACTIVITY_IDS_KEY, readSavedActivityIds } from "@/lib/storage";

const activity = activities[0];

beforeEach(() => {
  localStorage.clear();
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

  it("switches to in-progress with a timer placeholder on accept", async () => {
    const user = userEvent.setup();
    const onAnother = vi.fn();
    render(<ActivityCard activity={activity} onAnother={onAnother} />);

    await user.click(screen.getByRole("button", { name: "Let's do it" }));

    expect(screen.getByText("In progress")).toBeInTheDocument();
    expect(screen.getByTestId("timer-placeholder")).toBeInTheDocument();
    expect(screen.getByText("Timer goes here")).toBeInTheDocument();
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
    expect(onAnother).not.toHaveBeenCalled();
  });

  it("returns to suggested on Cancel without changing the activity", async () => {
    const user = userEvent.setup();
    render(<ActivityCard activity={activity} onAnother={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Let's do it" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByText("In progress")).not.toBeInTheDocument();
    expect(screen.getByText(activity.title)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Let's do it" }),
    ).toBeInTheDocument();
  });

  it('shows a friendly message and "Show me another" after I did it', async () => {
    const user = userEvent.setup();
    const onAnother = vi.fn();
    render(<ActivityCard activity={activity} onAnother={onAnother} />);

    await user.click(screen.getByRole("button", { name: "Let's do it" }));
    await user.click(screen.getByRole("button", { name: "I did it" }));

    expect(screen.getByText("Nice! You did it.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Show me another" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "I did it" }),
    ).not.toBeInTheDocument();
    expect(onAnother).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Show me another" }));

    expect(onAnother).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Nice! You did it.")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Let's do it" }),
    ).toBeInTheDocument();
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

    await user.click(save);
    expect(save).toHaveAttribute("aria-pressed", "true");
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
