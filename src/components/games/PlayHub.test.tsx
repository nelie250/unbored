import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { PlayHub } from "@/components/games/PlayHub";
import { GAMES, formatMinutes } from "@/lib/games/catalog";
import {
  GAMES_KEY,
  readFavouriteGames,
  writeFavouriteGames,
} from "@/lib/storage";
import { plainSpaces } from "@/lib/text";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
});

it("lists every game, with a link only for the ones you can play", () => {
  render(<PlayHub />);
  const items = screen.getAllByRole("listitem");
  expect(items).toHaveLength(GAMES.length);

  GAMES.forEach((game, index) => {
    const item = within(items[index]);
    expect(item.getByRole("heading", { name: game.name })).toBeInTheDocument();
    expect(item.getByText(game.description)).toBeInTheDocument();
    expect(item.getByText(formatMinutes(game.minutes))).toBeInTheDocument();
    if (game.playable) {
      const link = item.getByRole("link", { name: `Play ${game.name}` });
      expect(link).toHaveAttribute("href", `/play/${game.id}`);
      // What the card says is read with the link that covers it.
      expect(link).toHaveAccessibleDescription(
        expect.stringContaining(game.description),
      );
    } else {
      expect(item.queryByRole("link")).not.toBeInTheDocument();
      expect(item.getByText("Coming soon")).toBeInTheDocument();
    }
  });
});

it("marks the newest game, and the one in today's puzzle", () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  // A Thursday: Goodnight Windows.
  vi.setSystemTime(new Date(2026, 11, 31, 12));
  render(<PlayHub />);
  const link = (name: string) => screen.getByRole("link", { name });

  expect(link("Play Goodnight Windows")).toHaveAccessibleDescription(/^Today /);
  expect(link("Play Pixel Picture")).toHaveAccessibleDescription(/^New /);
  expect(screen.getAllByText("Today")).toHaveLength(1);
  expect(screen.getAllByText("New")).toHaveLength(1);
});

it("shows the best result only on games with one, also from older data", () => {
  // Saved before the other games existed, with a part that is broken.
  localStorage.setItem(
    GAMES_KEY,
    JSON.stringify({
      memory: { easy: { moves: 18, timeMs: 42_000 } },
      tileSlide: { easy: { moves: "many" } },
      miniSudoku: { "4-easy": { hints: 0, timeMs: 102_000 } },
    }),
  );
  render(<PlayHub />);
  const box = (name: string) =>
    screen.getByRole("link", { name: `Play ${name}` }).parentElement;

  expect(screen.getAllByText(/^Best\s/, { ignore: ".sr-only" })).toHaveLength(
    2,
  );
  expect(box("Mini Sudoku")).toHaveTextContent("Best 1:42");
  expect(box("Memory Match")).toHaveTextContent("Best 18 moves");
  expect(box("Tile Slide")).not.toHaveTextContent("Best");
  expect(
    screen.getByRole("link", { name: "Play Mini Sudoku" }),
  ).toHaveAccessibleDescription(/Best on 4 by 4 Easy: 1:42 with no\shints/);
});

const names = () =>
  screen
    .queryAllByRole("listitem")
    .map((item) => within(item).getByRole("heading").textContent);
const choose = (label: string) =>
  fireEvent.click(screen.getByRole("radio", { name: label }));
const heart = (name: string) =>
  screen.getByRole("button", { name: `Favourite ${name}` });

it("shows only the games of the chosen filter, and says how many", () => {
  render(<PlayHub />);
  expect(screen.getByRole("radio", { name: "All games" })).toBeChecked();

  choose("Under 5 min");
  expect(names()).toEqual(["Memory Match", "Word Scramble"]);
  expect(plainSpaces(screen.getByRole("status").textContent ?? "")).toBe(
    "2 games",
  );
  choose("Words");
  expect(names()).toEqual(["Word Scramble"]);
  expect(plainSpaces(screen.getByRole("status").textContent ?? "")).toBe(
    "1 game",
  );
  choose("All games");
  expect(names()).toHaveLength(GAMES.length);
});

it("keeps favourites on the device, and lists them", () => {
  const { unmount } = render(<PlayHub />);
  choose("Favourites");
  expect(screen.getByText(/^No favourites yet\./)).toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("No games");

  choose("All games");
  expect(heart("Tile Slide")).toHaveAttribute("aria-pressed", "false");
  fireEvent.click(heart("Tile Slide"));
  expect(heart("Tile Slide")).toHaveAttribute("aria-pressed", "true");
  expect(readFavouriteGames()).toEqual(["tile-slide"]);

  unmount();
  render(<PlayHub />);
  expect(heart("Tile Slide")).toHaveAttribute("aria-pressed", "true");
  choose("Favourites");
  expect(names()).toEqual(["Tile Slide"]);
});

it("moves the focus on when a game leaves the favourites", () => {
  writeFavouriteGames(["memory-match", "tile-slide", "pixel-picture"]);
  render(<PlayHub />);
  choose("Favourites");

  fireEvent.click(heart("Tile Slide"));
  expect(heart("Pixel Picture")).toHaveFocus();
  fireEvent.click(heart("Pixel Picture"));
  expect(heart("Memory Match")).toHaveFocus();
  fireEvent.click(heart("Memory Match"));
  expect(screen.getByRole("radio", { name: "Favourites" })).toHaveFocus();
  expect(readFavouriteGames()).toEqual([]);
});
