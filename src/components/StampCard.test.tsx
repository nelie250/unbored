import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { StampCard } from "@/components/StampCard";
import { writeHistory } from "@/lib/storage";

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 31, 12));
});

afterEach(() => {
  vi.useRealTimers();
});

it("says in words what each day of the week has", () => {
  writeHistory(
    [30, 31, 31].map((day, index) => ({
      id: `${index}`,
      activityId: "learn-a-folk-dance",
      completedAt: new Date(2026, 11, day, 9).toISOString(),
      minutesSpent: 5,
      finishedEarly: false,
    })),
  );
  render(<StampCard />);

  const days = screen.getAllByRole("listitem");
  expect(days).toHaveLength(7);
  expect(days[0]).toHaveTextContent("Monday: not done");
  expect(days[2]).toHaveTextContent("Wednesday: done");
  expect(days[3]).toHaveTextContent("Thursday, today: done");
  expect(days[4]).toHaveTextContent("Friday: not yet");
  // Three things on two days.
  expect(screen.getByText(/^Today: 2\sdone$/)).toBeInTheDocument();
  expect(screen.getByText(/^Streak: 2\sdays$/)).toBeInTheDocument();
});

it("counts again when the day changes on an open page", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 31, 23, 59));
  writeHistory([
    {
      id: "a",
      activityId: "learn-a-folk-dance",
      completedAt: new Date(2026, 11, 31, 9).toISOString(),
      minutesSpent: 5,
      finishedEarly: false,
    },
  ]);
  render(<StampCard />);
  expect(screen.getByText(/^Today: 1\sdone$/)).toBeInTheDocument();

  act(() => vi.advanceTimersByTime(2 * 60 * 1000));
  expect(screen.getByText(/^Streak: 1\sday$/)).toBeInTheDocument();
  expect(screen.getByText(/^Today: 0\sdone$/)).toBeInTheDocument();

  act(() => vi.advanceTimersByTime(24 * 60 * 60 * 1000));
  expect(screen.getByText(/^Streak: 0\sdays$/)).toBeInTheDocument();
});

it("says how it works, also before anything is done", () => {
  render(<StampCard />);
  expect(
    screen.getByText("Do one thing a day to grow your streak."),
  ).toBeInTheDocument();
  expect(screen.getAllByRole("listitem")[3]).toHaveTextContent(
    "Thursday, today: not yet",
  );
});
