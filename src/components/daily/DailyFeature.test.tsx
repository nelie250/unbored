import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { DailyFeature } from "@/components/daily/DailyFeature";

const PLAY = {
  game: "goodnightWindows",
  level: "medium",
  result: { moves: 7, par: 6, hints: 0, timeMs: 83_000 },
};

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ["Date"] });
  // A Thursday: Goodnight Windows, Medium.
  vi.setSystemTime(new Date(2026, 11, 31, 12));
});

afterEach(() => {
  vi.useRealTimers();
});

const LAYOUTS = ["hub", "home"] as const;

it.each(LAYOUTS)(
  "shows today's game, its level and the date, with one link to it, on %s",
  (layout) => {
    render(<DailyFeature layout={layout} />);

    expect(
      screen.getByRole("heading", { name: "Today's puzzle" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Goodnight Windows")).toBeInTheDocument();
    const card = screen.getByRole("region", { name: "Today's puzzle" });
    expect(card).toHaveTextContent("Medium");
    expect(card).toHaveTextContent("31 Dec");
    expect(screen.queryByText(/puzzle streak/)).toBeNull();
    expect(screen.queryByText("Done today")).toBeNull();
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAccessibleName("Play today's puzzle");
    expect(links[0]).toHaveAttribute("href", "/daily");
  },
);

it.each(LAYOUTS)(
  "says when it is done, with the streak and a link, on %s",
  (layout) => {
    localStorage.setItem(
      "unbored:v1:daily",
      JSON.stringify({ completed: { "2026-12-31": PLAY } }),
    );
    render(<DailyFeature layout={layout} />);

    expect(screen.getByText("Done today")).toBeInTheDocument();
    const card = screen.getByRole("region", { name: "Today's puzzle" });
    expect(card).toHaveTextContent(
      layout === "hub" ? /Your streak1\sday/ : /1-day puzzle streak/,
    );
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAccessibleName("See result of today's puzzle");
  },
);

it("gives the streak and today's time a place of their own on the hub", () => {
  const { unmount } = render(<DailyFeature layout="hub" />);
  const valueOf = (label: string) => screen.getByText(label).nextElementSibling;
  expect(valueOf("Your streak")).toHaveTextContent("None yet");
  expect(valueOf("Your time today")).toHaveTextContent("Not played");
  unmount();

  localStorage.setItem(
    "unbored:v1:daily",
    JSON.stringify({ completed: { "2026-12-30": PLAY, "2026-12-31": PLAY } }),
  );
  render(<DailyFeature layout="hub" />);
  expect(valueOf("Your streak")).toHaveTextContent("2 days");
  expect(valueOf("Your time today")).toHaveTextContent("1:23");
});

it.each(LAYOUTS)("shows the par of Goodnight Windows on %s", (layout) => {
  render(<DailyFeature layout={layout} />);
  expect(
    screen.getByRole("region", { name: "Today's puzzle" }),
  ).toHaveTextContent(/par\s\d/);
});

it.each(LAYOUTS)("shows no par for a game without one on %s", (layout) => {
  // A Wednesday: Tile Slide.
  vi.setSystemTime(new Date(2026, 11, 30, 12));
  render(<DailyFeature layout={layout} />);
  expect(
    screen.getByRole("region", { name: "Today's puzzle" }),
  ).not.toHaveTextContent(/par\s/);
});

it("does not guess the day on the server", () => {
  expect(renderToString(<DailyFeature layout="home" />)).toContain(
    "A new one every day",
  );
});
