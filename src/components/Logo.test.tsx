import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { HomeScreen } from "@/components/HomeScreen";

it("has a face in the name on Home, which changes with an activity", () => {
  render(<HomeScreen />);
  const face = () =>
    screen.getByText("Unbored").parentElement?.querySelector("svg")?.innerHTML;
  const bored = face();
  expect(bored).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Surprise me" }));
  expect(face()).toBeTruthy();
  expect(face()).not.toBe(bored);
});
