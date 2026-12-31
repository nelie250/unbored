import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { UnwindScreen } from "@/components/UnwindScreen";
import { writeSettings } from "@/lib/storage";

beforeEach(() => {
  localStorage.clear();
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

  describe("with sound chosen on the settings page", () => {
    /** Enough of the browser's audio for the page to make its sound. */
    function stubAudio() {
      const node = (): object =>
        new Proxy(
          {},
          {
            get: (_, name) =>
              name === "connect"
                ? node
                : ["gain", "frequency", "delayTime"].includes(String(name))
                  ? node()
                  : () => undefined,
            set: () => true,
          },
        );
      const started = vi.fn();
      class FakeAudio {
        currentTime = 0;
        sampleRate = 1;
        destination = {};
        createGain = node;
        createOscillator = node;
        createBufferSource = node;
        createBiquadFilter = node;
        createDelay = node;
        createBuffer = () => ({ getChannelData: () => [] });
        close = async () => {};
        constructor() {
          started();
        }
      }
      vi.stubGlobal("AudioContext", FakeAudio);
      return started;
    }

    beforeEach(() => {
      writeSettings({ theme: "device", unwindSound: true });
    });

    it("starts with the first tap, because browsers ask for one", () => {
      const started = stubAudio();
      render(<UnwindScreen />);
      expect(started).not.toHaveBeenCalled();
      fireEvent.pointerUp(document.body);
      expect(started).toHaveBeenCalledOnce();
      expect(
        screen.getByRole("button", { name: "Turn sound off" }),
      ).toBeInTheDocument();

      // Turning it off is for good: another tap does not bring it back.
      fireEvent.click(screen.getByRole("button", { name: "Turn sound off" }));
      fireEvent.pointerUp(document.body);
      expect(started).toHaveBeenCalledOnce();
    });

    it("is not switched on and off again by the sound button itself", () => {
      const started = stubAudio();
      render(<UnwindScreen />);
      const button = screen.getByRole("button", { name: "Turn sound on" });
      fireEvent.pointerUp(button);
      fireEvent.click(button);
      expect(started).toHaveBeenCalledOnce();
      expect(button).toHaveAccessibleName("Turn sound off");
    });
  });
});
