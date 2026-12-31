import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MemoryMatchScreen } from "@/components/games/MemoryMatchScreen";
import { GAMES_KEY, readGameRecords, writeGameRecords } from "@/lib/storage";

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

const card = (number: number) =>
  screen.getByRole("button", { name: new RegExp(`^Card ${number},`) });
const button = (name: RegExp | string) => screen.getByRole("button", { name });
const status = () => screen.getByRole("status");

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function start(size: RegExp = /^Easy/) {
  render(<MemoryMatchScreen />);
  fireEvent.click(button(size));
}

/** The mocked shuffle leaves pairs side by side: 1 and 2, 3 and 4, ... */
function solveEasy() {
  for (let number = 1; number <= 12; number += 1) {
    fireEvent.click(card(number));
  }
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(0.999999);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("MemoryMatchScreen", () => {
  it.each([
    [/^Easy/, 12, 3],
    [/^Medium/, 16, 4],
    [/^Hard/, 24, 4],
  ])("deals %s face down, without taking focus", (size, cards, rows) => {
    start(size);
    expect(screen.getAllByRole("row")).toHaveLength(rows);
    expect(screen.getAllByRole("gridcell")).toHaveLength(cards);
    expect(screen.getAllByRole("button", { name: /face down$/ })).toHaveLength(
      cards,
    );
    expect(document.body).toHaveFocus();
  });

  it("announces a match and labels the cards", () => {
    start();
    fireEvent.click(card(1));
    expect(card(1)).toHaveAccessibleName("Card 1, pencil");
    fireEvent.click(card(2));
    expect(card(1)).toHaveAccessibleName("Card 1, pencil, matched");
    expect(status()).toHaveTextContent("Match: pencil. 1 of 6 pairs found.");
  });

  it("turns a mismatch back over after a moment", () => {
    start();
    fireEvent.click(card(1));
    fireEvent.click(card(3));
    expect(status()).toHaveTextContent("No match.");
    expect(card(3)).toHaveAccessibleName("Card 3, open book");
    wait(1300);
    expect(card(1)).toHaveAccessibleName("Card 1, face down");
    expect(card(3)).toHaveAccessibleName("Card 3, face down");
  });

  it("gives a new pair its full time after an early third card", () => {
    start();
    fireEvent.click(card(1));
    fireEvent.click(card(3));
    wait(800);
    fireEvent.click(card(5));
    wait(800);
    expect(card(1)).toHaveAccessibleName("Card 1, face down");
    expect(card(5)).toHaveAccessibleName("Card 5, basketball");
  });

  it("moves between cards with the arrow keys, using one Tab stop", () => {
    start();
    fireEvent.keyDown(card(1), { key: "ArrowRight" });
    expect(card(2)).toHaveFocus();
    fireEvent.keyDown(card(2), { key: "ArrowDown" });
    expect(card(6)).toHaveFocus();
    expect(card(6)).toHaveAttribute("tabindex", "0");
    expect(
      screen
        .getAllByRole("button", { name: /^Card/ })
        .filter((element) => element.tabIndex === 0),
    ).toHaveLength(1);
  });

  it("starts the clock with the first card and pauses it when hidden", () => {
    start();
    wait(5000);
    expect(screen.getByText("0:00")).toBeInTheDocument();
    fireEvent.click(card(1));
    wait(3000);
    expect(screen.getByText("0:03")).toBeInTheDocument();

    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    fireEvent(document, new Event("visibilitychange"));
    wait(60_000);
    hidden.mockReturnValue(false);
    fireEvent(document, new Event("visibilitychange"));
    wait(2000);
    expect(screen.getByText("0:05")).toBeInTheDocument();
  });

  it("finishes, saves the best and plays again", () => {
    start();
    fireEvent.click(card(1));
    wait(62_000);
    for (let number = 2; number <= 12; number += 1) {
      fireEvent.click(card(number));
    }
    expect(status()).toHaveTextContent("You found every pair!");
    expect(screen.getByRole("grid")).toBeInTheDocument();

    wait(800);
    expect(
      screen.getByRole("heading", { name: "Nice! 6\u00a0moves in 1:02" }),
    ).toHaveFocus();
    expect(
      screen.getByText("That is your best on Easy so far."),
    ).toBeInTheDocument();
    expect(readGameRecords()).toEqual({
      memory: { easy: { moves: 6, timeMs: 62_000 } },
      tileSlide: {},
      wordScramble: {},
      miniSudoku: {},
      goodnightWindows: {},
      pixelPicture: {},
    });
    expect(
      screen.getAllByRole("link", { name: "Back to Play" })[0],
    ).toHaveAttribute("href", "/play");

    fireEvent.click(button("Play again"));
    expect(card(1)).toHaveFocus();
    expect(card(1)).toHaveAccessibleName("Card 1, face down");
    expect(screen.getByText("0:00")).toBeInTheDocument();
  });

  it("keeps a better earlier best", () => {
    const best = {
      memory: { easy: { moves: 6, timeMs: 1 } },
      tileSlide: {},
      wordScramble: {},
      miniSudoku: {},
      goodnightWindows: {},
      pixelPicture: {},
    };
    writeGameRecords(best);
    start();
    fireEvent.click(card(1));
    wait(5000);
    for (let number = 2; number <= 12; number += 1) {
      fireEvent.click(card(number));
    }
    wait(800);
    expect(
      screen.getByText("Your best on Easy: 6 moves in 0:00."),
    ).toBeInTheDocument();
    expect(readGameRecords()).toEqual(best);
  });

  it("restarts, and shows the best of each size", () => {
    start();
    solveEasy();
    wait(800);
    // The levels stay above the result, so another one is a press away.
    fireEvent.click(button(/^Hard/));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getAllByRole("gridcell")).toHaveLength(24);
    expect(screen.getByText("No best on Hard yet")).toBeInTheDocument();

    fireEvent.click(button(/^Easy/));
    expect(screen.getByText(/^Best on Easy:/)).toHaveTextContent(
      "Best on Easy: 6 moves in 0:00",
    );
    fireEvent.click(card(1));
    fireEvent.click(card(3));
    fireEvent.click(button("Restart"));
    fireEvent.click(button("Yes, start again"));
    expect(screen.getAllByRole("button", { name: /face down$/ })).toHaveLength(
      12,
    );
  });

  it("works with broken saved data, and renders on the server", () => {
    localStorage.setItem(GAMES_KEY, '{"memory":{"easy":"oops"}}');
    expect(renderToString(<MemoryMatchScreen />)).not.toContain("Card 1");
    render(<MemoryMatchScreen />);
    expect(screen.getByText("No best on Easy yet")).toBeInTheDocument();
  });
});
