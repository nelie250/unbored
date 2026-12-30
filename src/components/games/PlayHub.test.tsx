import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";

import { PlayHub } from "@/components/games/PlayHub";
import { GAMES } from "@/lib/games/catalog";

it("lists every game, with a link only for the ones you can play", () => {
  render(<PlayHub />);
  const items = screen.getAllByRole("listitem");
  expect(items).toHaveLength(GAMES.length);

  GAMES.forEach((game, index) => {
    const item = within(items[index]);
    expect(item.getByRole("heading", { name: game.name })).toBeInTheDocument();
    expect(item.getByText(game.description)).toBeInTheDocument();
    expect(item.getByText(game.time)).toBeInTheDocument();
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
