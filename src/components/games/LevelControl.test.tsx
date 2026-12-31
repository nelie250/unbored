import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LevelControl } from "@/components/games/LevelControl";
import { SudokuScreen } from "@/components/games/SudokuScreen";
import { TileSlideScreen } from "@/components/games/TileSlideScreen";
import { readLastLevel, writeLastLevel } from "@/lib/storage";

const button = (name: RegExp | string) => screen.getByRole("button", { name });
const pressed = () =>
  within(screen.getByRole("group", { name: "Level" }))
    .getAllByRole("button", { pressed: true })
    .map((element) =>
      // Without the short name for phones, which is only for the eye.
      [...element.childNodes]
        .filter(
          (node) =>
            !(node instanceof Element && node.hasAttribute("aria-hidden")),
        )
        .map((node) => node.textContent)
        .join(""),
    );

beforeEach(() => {
  localStorage.clear();
});

describe("LevelControl", () => {
  it("marks the level being played, with full names for every level", () => {
    render(
      <LevelControl
        game="miniSudoku"
        current="6-easy"
        inProgress={false}
        onChoose={() => {}}
      />,
    );
    expect(pressed()).toEqual(["6 by 6 Easy"]);
    for (const name of ["4 by 4 Easy", "4 by 4 Hard", "6 by 6 Hard"]) {
      expect(button(name)).toHaveAttribute("aria-pressed", "false");
    }
  });

  it("starts a new game at once when nothing was played, and remembers", () => {
    const onChoose = vi.fn();
    render(
      <LevelControl
        game="memory"
        current="easy"
        inProgress={false}
        onChoose={onChoose}
      />,
    );
    fireEvent.click(button("Easy"));
    expect(onChoose).not.toHaveBeenCalled();
    fireEvent.click(button("Hard"));
    expect(onChoose).toHaveBeenCalledExactlyOnceWith("hard");
    expect(readLastLevel("memory")).toBe("hard");
  });
});

describe("changing the level of a game", () => {
  const tile = () => screen.getAllByRole("button", { name: /can move$/ })[0];
  const moves = () => screen.getByText("Moves").nextSibling;

  it("opens at the level played last", () => {
    writeLastLevel("tileSlide", "normal");
    render(<TileSlideScreen />);
    expect(pressed()).toEqual(["Medium"]);
    expect(screen.getByRole("group", { name: "Board, 4 by 4" })).toBeVisible();
    expect(document.body).toHaveFocus();
  });

  it("asks first when a move was made, and can keep the game", () => {
    render(<TileSlideScreen />);
    fireEvent.click(tile());
    button("Medium").focus();
    fireEvent.click(button("Medium"));
    const dialog = screen.getByRole("dialog", { name: "Start a new game?" });
    expect(dialog).toHaveAccessibleDescription(/^Changing to Medium ends/);

    fireEvent.click(button("Keep playing"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button("Medium")).toHaveFocus();
    expect(pressed()).toEqual(["Easy"]);
    expect(moves()).toHaveTextContent("1");
    expect(readLastLevel("tileSlide")).toBe("easy");

    fireEvent.click(button("Medium"));
    fireEvent.click(button("Start new game"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button("Medium")).toHaveFocus();
    expect(pressed()).toEqual(["Medium"]);
    expect(moves()).toHaveTextContent("0");

    // The new game has no moves yet, so there is nothing to ask about.
    fireEvent.click(button("Easy"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(pressed()).toEqual(["Easy"]);
  });
});

it.each([
  {
    Screen: TileSlideScreen,
    levels: '{"tileSlide":"normal"}',
    games: '{"tileSlide":{"normal":{"moves":90,"timeMs":5000}}}',
    label: "Medium",
    best: "Best on Medium: 90 moves in 0:05",
  },
  {
    Screen: SudokuScreen,
    levels: '{"miniSudoku":"6-harder"}',
    games: '{"miniSudoku":{"6-harder":{"hints":1,"timeMs":7000}}}',
    label: "6 by 6 Hard",
    best: "Best on 6 by 6 Hard: 0:07 with 1 hint",
  },
])(
  "shows older saved results under the new name $label",
  ({ Screen, levels, games, label, best }) => {
    localStorage.setItem("unbored:v1:game-levels", levels);
    localStorage.setItem("unbored:v1:games", games);
    render(<Screen />);
    expect(screen.getByRole("button", { name: label })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText(/^Best on/)).toHaveTextContent(best);
  },
);
