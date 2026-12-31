import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DailyScreen } from "@/components/daily/DailyScreen";
import { PixelPictureScreen } from "@/components/games/PixelPictureScreen";
import { PIXEL_PICTURES } from "@/data/pixel-pictures";
import { pictureForDay, pictureSquares } from "@/lib/games/pixel-picture";
import {
  readDailyRecords,
  readGameRecords,
  readHistory,
  readSeenPictures,
} from "@/lib/storage";

/** The picture that Math.random = 0 gives first: a heart. */
const HEART = PIXEL_PICTURES.easy[0];

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const square = (row: number, column: number) =>
  button(new RegExp(`^Row ${row}, column ${column},`));
const status = () => screen.getByRole("status");

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

/** Taps every square of a picture that is not filled yet. */
function solve(filled: readonly boolean[], size: number) {
  filled.forEach((inside, index) => {
    const target = square(Math.floor(index / size) + 1, (index % size) + 1);
    if (inside && !/, filled/.test(target.getAttribute("aria-label") ?? "")) {
      fireEvent.click(target);
    }
  });
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(0);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("PixelPictureScreen", () => {
  it("makes no puzzle on the server", () => {
    expect(renderToString(<PixelPictureScreen />)).not.toContain("Row 1");
  });

  it.each([
    ["Easy", 5],
    ["Medium", 8],
    ["Hard", 10],
  ])("shows a grid with clues for %s", (level, size) => {
    render(<PixelPictureScreen />);
    fireEvent.click(button(level));
    const grid = within(screen.getByRole("grid", { name: "Squares" }));
    expect(grid.getAllByRole("row")).toHaveLength(size);
    expect(grid.getAllByRole("gridcell")).toHaveLength(size * size);
    for (const name of ["Row clues", "Column clues"]) {
      const clues = within(screen.getByRole("list", { name }));
      expect(clues.getAllByRole("listitem")).toHaveLength(size);
    }
    expect(document.body).toHaveFocus();
  });

  it("reads a square with the clues of its row and column", () => {
    render(<PixelPictureScreen />);
    expect(square(1, 2)).toHaveAccessibleName("Row 1, column 2, blank");
    expect(square(1, 2)).toHaveAccessibleDescription("Row 1: 1, 1 Column 2: 4");
  });

  it("fills or marks with a tap, and takes it back with another", () => {
    render(<PixelPictureScreen />);
    fireEvent.click(square(1, 1));
    expect(square(1, 1)).toHaveAccessibleName(/, filled$/);
    expect(status()).toHaveTextContent("Row 1, column 1, filled");
    fireEvent.click(square(1, 1));
    expect(square(1, 1)).toHaveAccessibleName(/, blank$/);

    fireEvent.click(button("Mark empty"));
    expect(button("Mark empty")).toHaveAttribute("aria-pressed", "true");
    expect(button("Fill")).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(square(1, 1));
    expect(square(1, 1)).toHaveAccessibleName(/, marked empty$/);
  });

  it("moves with arrows, fills with Space and marks with X", () => {
    render(<PixelPictureScreen />);
    act(() => square(1, 1).focus());
    fireEvent.keyDown(square(1, 1), { key: "ArrowRight" });
    fireEvent.keyDown(square(1, 2), { key: "ArrowDown" });
    expect(square(2, 2)).toHaveFocus();
    expect(square(2, 2)).toHaveAttribute("tabindex", "0");
    fireEvent.keyDown(square(2, 2), { key: " " });
    // Holding the key down changes nothing more.
    fireEvent.keyDown(square(2, 2), { key: " ", repeat: true });
    expect(square(2, 2)).toHaveAccessibleName(/, filled$/);
    fireEvent.keyDown(square(2, 2), { key: "X" });
    expect(square(2, 2)).toHaveAccessibleName(/, marked empty$/);
  });

  it("starts the clock with the first square, not before", () => {
    render(<PixelPictureScreen />);
    wait(5000);
    expect(screen.getByText("0:00")).toBeInTheDocument();
    fireEvent.click(square(1, 1));
    wait(3000);
    expect(screen.getByText("0:03")).toBeInTheDocument();
  });

  it("crosses out a clue once its line is right", () => {
    render(<PixelPictureScreen />);
    fireEvent.click(square(1, 2));
    expect(screen.queryByText("Row 1: 1, 1, done")).toBeNull();
    fireEvent.click(square(1, 4));
    expect(screen.getByText("Row 1: 1, 1, done")).toBeInTheDocument();
  });

  it("shows mistakes only when asked", () => {
    render(<PixelPictureScreen />);
    fireEvent.click(square(1, 1));
    expect(square(1, 1)).toHaveAccessibleName(/, filled$/);
    fireEvent.click(button("Show mistakes"));
    expect(button("Show mistakes")).toHaveAttribute("aria-pressed", "true");
    expect(square(1, 1)).toHaveAccessibleName(/, filled, mistake$/);
    expect(square(1, 1)).toHaveTextContent("!");
  });

  it("gives hints that count and stay", () => {
    render(<PixelPictureScreen />);
    fireEvent.click(button("Hint"));
    expect(square(1, 2)).toHaveAccessibleName(/, filled, hint$/);
    expect(status()).toHaveTextContent("Hint: Row 1, column 2, filled, hint.");
    expect(screen.getByText("Hints").nextSibling).toHaveTextContent("1");
    fireEvent.click(square(1, 2));
    expect(square(1, 2)).toHaveAccessibleName(/, filled, hint$/);
    expect(status()).toHaveTextContent(/came from a hint/);
  });

  it("finishes with the picture and its title, saves, and moves on", () => {
    render(<PixelPictureScreen />);
    fireEvent.click(button("Hint"));
    wait(61_000);
    solve(pictureSquares(HEART), 5);
    expect(status()).toHaveTextContent("Solved! The picture is: Heart.");
    wait(1000);

    expect(
      screen.getByRole("heading", { name: "Nice! 1:01 with 1\u00a0hint" }),
    ).toHaveFocus();
    expect(screen.getByRole("figure")).toHaveTextContent("Heart");
    const result = { hints: 1, timeMs: 61_000 };
    expect(readGameRecords().pixelPicture).toEqual({ easy: result });
    expect(readHistory()[0]).toMatchObject({
      activityId: "pixel-picture",
      play: { game: "pixelPicture", level: "easy", result },
    });

    fireEvent.click(button("Play again"));
    expect(square(1, 1)).toHaveFocus();
    expect(readSeenPictures()).toEqual(["heart", PIXEL_PICTURES.easy[1].id]);
    expect(screen.getByText(/^Best on Easy:/)).toHaveTextContent(
      "1:01 with 1 hint",
    );
  });

  it("is the daily puzzle on Sundays, and shows the picture afterwards", () => {
    vi.setSystemTime(new Date(2027, 0, 3, 12));
    const picture = pictureForDay("medium", "2027-01-03");
    const { unmount } = render(<DailyScreen />);
    expect(screen.queryByRole("group", { name: "Level" })).toBeNull();
    solve(pictureSquares(picture), 8);
    wait(1000);
    expect(screen.getByRole("figure")).toHaveTextContent(picture.title);
    expect(readDailyRecords().completed["2027-01-03"]?.game).toBe(
      "pixelPicture",
    );
    // The library of the normal game is left alone.
    expect(readSeenPictures()).toEqual([]);
    unmount();
    render(<DailyScreen />);
    expect(screen.getByRole("figure")).toHaveTextContent(picture.title);
  });
});
