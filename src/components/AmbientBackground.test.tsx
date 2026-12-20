import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AmbientBackground } from "@/components/AmbientBackground";
import { MAX_RIPPLES, RIPPLE_COLORS } from "@/lib/effects";

function stubMatchMedia(initialMatches: boolean) {
  const listeners = new Set<() => void>();
  const query = {
    matches: initialMatches,
    addEventListener: vi.fn((_event: string, listener: () => void) => {
      listeners.add(listener);
    }),
    removeEventListener: vi.fn((_event: string, listener: () => void) => {
      listeners.delete(listener);
    }),
  };
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => query),
  );
  return {
    query,
    setMatches(matches: boolean) {
      query.matches = matches;
      for (const listener of listeners) {
        listener();
      }
    },
  };
}

function tapAt(x: number, y: number) {
  act(() => {
    window.dispatchEvent(
      new MouseEvent("pointerdown", { clientX: x, clientY: y }),
    );
  });
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("AmbientBackground", () => {
  it("renders a decorative, non-interactive aurora with blobs and grain", () => {
    render(<AmbientBackground />);

    const layer = document.querySelector(".aurora");
    expect(layer).not.toBeNull();
    expect(layer).toHaveAttribute("aria-hidden", "true");
    expect(layer).toHaveClass("pointer-events-none");
    expect(document.querySelectorAll(".aurora-blob")).toHaveLength(2);
    expect(document.querySelector(".aurora-grain")).not.toBeNull();
  });

  it("draws three rings per tap, cycling the glow colours", () => {
    vi.useFakeTimers();
    render(<AmbientBackground />);

    tapAt(120, 80);

    const ripples = document.querySelectorAll<HTMLElement>(".aurora-ripple");
    expect(ripples).toHaveLength(1);
    expect(ripples[0].querySelectorAll(".aurora-ripple__ring")).toHaveLength(3);
    expect(ripples[0].style.getPropertyValue("--ripple-color")).toBe(
      RIPPLE_COLORS[0],
    );

    tapAt(140, 90);
    tapAt(160, 100);

    const colored = document.querySelectorAll<HTMLElement>(".aurora-ripple");
    expect(colored[1].style.getPropertyValue("--ripple-color")).toBe(
      RIPPLE_COLORS[1],
    );
    expect(colored[2].style.getPropertyValue("--ripple-color")).toBe(
      RIPPLE_COLORS[0],
    );
  });

  it("caps how many ripples exist at once and removes them after they fade", () => {
    vi.useFakeTimers();
    render(<AmbientBackground />);

    for (let index = 0; index < MAX_RIPPLES + 4; index += 1) {
      tapAt(index * 10, index * 10);
    }

    expect(document.querySelectorAll(".aurora-ripple")).toHaveLength(
      MAX_RIPPLES,
    );

    act(() => {
      vi.advanceTimersByTime(2400);
    });

    expect(document.querySelectorAll(".aurora-ripple")).toHaveLength(0);
  });

  it("does not create ripples when reduced motion is requested", () => {
    stubMatchMedia(true);
    render(<AmbientBackground />);

    tapAt(100, 100);
    tapAt(150, 150);

    expect(document.querySelectorAll(".aurora-ripple")).toHaveLength(0);
  });

  it("clears existing ripples if reduced motion turns on later", () => {
    const media = stubMatchMedia(false);
    render(<AmbientBackground />);

    tapAt(100, 100);
    expect(document.querySelectorAll(".aurora-ripple")).toHaveLength(1);

    act(() => {
      media.setMatches(true);
    });

    expect(document.querySelectorAll(".aurora-ripple")).toHaveLength(0);

    act(() => {
      media.setMatches(false);
    });

    expect(document.querySelectorAll(".aurora-ripple")).toHaveLength(0);
  });

  it("pauses the animation while the tab is hidden", () => {
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    render(<AmbientBackground />);

    expect(document.querySelector(".aurora")).toHaveAttribute(
      "data-paused",
      "true",
    );

    hidden.mockReturnValue(false);
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(document.querySelector(".aurora")).not.toHaveAttribute(
      "data-paused",
    );
  });
});
