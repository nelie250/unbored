import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LevelControl } from "@/components/games/LevelControl";
import { TileSlideScreen } from "@/components/games/TileSlideScreen";
import { readLastLevel, writeLastLevel } from "@/lib/storage";

const button = (name: RegExp | string) => screen.getByRole("button", { name });
const pressed = () =>
  within(screen.getByRole("group", { name: "Level" }))
    .getAllByRole("button", { pressed: true })
    .map((element) => element.textContent);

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
    for (const name of ["4 by 4 Easy", "4 by 4 Harder", "6 by 6 Harder"]) {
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
    expect(pressed()).toEqual(["Normal"]);
    expect(screen.getByRole("group", { name: "Board, 4 by 4" })).toBeVisible();
    expect(document.body).toHaveFocus();
  });

  it("asks first when a move was made, and can keep the game", () => {
    render(<TileSlideScreen />);
    fireEvent.click(tile());
    button("Normal").focus();
    fireEvent.click(button("Normal"));
    const dialog = screen.getByRole("dialog", { name: "Start a new game?" });
    expect(dialog).toHaveAccessibleDescription(/^Changing to Normal ends/);

    fireEvent.click(button("Keep playing"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button("Normal")).toHaveFocus();
    expect(pressed()).toEqual(["Easy"]);
    expect(moves()).toHaveTextContent("1");
    expect(readLastLevel("tileSlide")).toBe("easy");

    fireEvent.click(button("Normal"));
    fireEvent.click(button("Start new game"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button("Normal")).toHaveFocus();
    expect(pressed()).toEqual(["Normal"]);
    expect(moves()).toHaveTextContent("0");

    // The new game has no moves yet, so there is nothing to ask about.
    fireEvent.click(button("Easy"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(pressed()).toEqual(["Easy"]);
  });
});
