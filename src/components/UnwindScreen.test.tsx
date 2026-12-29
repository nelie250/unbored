import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { UnwindScreen } from "@/components/UnwindScreen";

beforeEach(() => {
  // jsdom has no canvas; the page must still work without one.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("UnwindScreen", () => {
  it("shows the title, written breathing guide and sound switched off", () => {
    render(<UnwindScreen />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Unwind" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Breathe in for four seconds, then out for six seconds.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Turn sound on" }),
    ).toBeInTheDocument();
  });

  it("changes the breathing words as time passes", () => {
    vi.useFakeTimers();
    render(<UnwindScreen />);

    // The clock starts seven seconds in, part way through a breath out.
    expect(screen.getByText("Breathe out")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(3200);
    });
    expect(screen.getByText("Breathe in")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByText("Breathe out")).toBeInTheDocument();
  });

  it("stays usable when the device has no audio", async () => {
    vi.stubGlobal("AudioContext", undefined);
    const user = userEvent.setup();
    render(<UnwindScreen />);

    await user.click(screen.getByRole("button", { name: "Turn sound on" }));

    expect(
      screen.getByRole("button", { name: "Turn sound on" }),
    ).toBeInTheDocument();
  });
});
