import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { SettingsScreen } from "@/components/SettingsScreen";
import { readSettings } from "@/lib/storage";

const button = (name: string) => screen.getByRole("button", { name });

beforeEach(() => {
  localStorage.clear();
});

describe("SettingsScreen", () => {
  it("matches the device until another theme is chosen, and saves that", () => {
    render(<SettingsScreen />);
    expect(screen.getByRole("group", { name: "Theme" })).toBeInTheDocument();
    expect(button("Auto")).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(button("Dark"));
    expect(button("Dark")).toHaveAttribute("aria-pressed", "true");
    expect(button("Auto")).toHaveAttribute("aria-pressed", "false");
    expect(readSettings()).toEqual({ theme: "dark", unwindSound: false });
  });

  it("shows only icons for the theme and the source, with names", () => {
    render(<SettingsScreen />);
    for (const name of ["Light", "Dark", "Auto"]) {
      expect(button(name)).toHaveTextContent(/^$/);
      expect(button(name)).toHaveAttribute("title", name);
    }
    const source = screen.getByRole("link", { name: /GitHub/ });
    expect(source).toHaveTextContent(/^$/);
    expect(source).toHaveAttribute("title", "GitHub");
  });

  it("switches the sound of Unwind, and says what that does", () => {
    render(<SettingsScreen />);
    const sound = screen.getByRole("switch", { name: "Play sound on Unwind" });
    expect(sound).toHaveAttribute("aria-checked", "false");
    expect(sound).toHaveAccessibleDescription(/Games have no sound/);
    fireEvent.click(sound);
    expect(sound).toHaveAttribute("aria-checked", "true");
    expect(readSettings().unwindSound).toBe(true);
  });

  it("tells about the app, with a link to its source", () => {
    render(<SettingsScreen />);
    expect(screen.getByText(/^Version/).parentElement).toHaveTextContent(
      /Everything stays on this device\.$/,
    );
    expect(screen.getByRole("link", { name: /GitHub/ })).toHaveAttribute(
      "href",
      "https://github.com/nelie250/unbored",
    );
  });
});
