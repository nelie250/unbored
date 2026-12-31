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
    expect(screen.getByText("Medium · 31 Dec")).toBeInTheDocument();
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
    expect(screen.getByText("1-day").parentElement).toHaveTextContent(
      "1-day puzzle streak",
    );
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAccessibleName("See result of today's puzzle");
  },
);

it("does not guess the day on the server", () => {
  expect(renderToString(<DailyFeature layout="home" />)).toContain(
    "A new one every day",
  );
});
