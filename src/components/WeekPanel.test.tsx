import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { WeekPanel } from "@/components/WeekPanel";
import { writeHistory } from "@/lib/storage";

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 31, 12));
});

afterEach(() => {
  vi.useRealTimers();
});

it("says in words which of the last 7 days have something finished", () => {
  writeHistory(
    [30, 31, 31].map((day, index) => ({
      id: `${index}`,
      activityId: "learn-a-folk-dance",
      completedAt: new Date(2026, 11, day, 9).toISOString(),
      minutesSpent: 5,
      finishedEarly: false,
    })),
  );
  render(<WeekPanel />);

  const days = screen.getAllByRole("listitem");
  expect(days).toHaveLength(7);
  expect(days[0]).toHaveTextContent("Friday: nothing yet");
  expect(days[5]).toHaveTextContent("Wednesday: done");
  expect(days[6]).toHaveTextContent("Today: done");
  expect(
    screen.getByText(/^2\sdays in a row · 2\sdone today$/),
  ).toBeInTheDocument();
});

it("says how to begin when there is no streak", () => {
  render(<WeekPanel />);
  expect(
    screen.getByText("Finish something to start a streak."),
  ).toBeInTheDocument();
});
