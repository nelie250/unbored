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
  expect(days[0]).toHaveTextContent("Monday: nothing");
  expect(days[2]).toHaveTextContent("Wednesday: done");
  expect(days[3]).toHaveTextContent("Today: done");
  expect(days[4]).toHaveTextContent("Friday: still to come");
  expect(screen.getByText(/^2\sdays in a row$/)).toBeInTheDocument();
  expect(screen.getByText("2 done today")).toBeInTheDocument();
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
  expect(screen.getByText("1 done today")).toBeInTheDocument();

  act(() => vi.advanceTimersByTime(2 * 60 * 1000));
  expect(screen.getByText(/^1\sday in a row$/)).toBeInTheDocument();
  expect(screen.getByText("0 done today")).toBeInTheDocument();

  act(() => vi.advanceTimersByTime(24 * 60 * 60 * 1000));
  expect(
    screen.getByText("Finish something to start a streak."),
  ).toBeInTheDocument();
});

it("says how to begin when there is no streak", () => {
  render(<StampCard />);
  expect(
    screen.getByText("Finish something to start a streak."),
  ).toBeInTheDocument();
});
