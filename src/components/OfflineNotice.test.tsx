import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { OfflineNotice } from "@/components/OfflineNotice";

const NOTICE_TEXT = "You're offline, everything still works.";
const originalOnLine = Object.getOwnPropertyDescriptor(
  window.navigator,
  "onLine",
);
let online = true;

function setOnline(value: boolean) {
  online = value;
}

beforeEach(() => {
  online = true;
  Object.defineProperty(window.navigator, "onLine", {
    configurable: true,
    get: () => online,
  });
});

afterEach(() => {
  if (originalOnLine) {
    Object.defineProperty(window.navigator, "onLine", originalOnLine);
  } else {
    delete (window.navigator as { onLine?: boolean }).onLine;
  }
});

describe("OfflineNotice", () => {
  it("is hidden while online", () => {
    render(<OfflineNotice />);

    expect(screen.queryByText(NOTICE_TEXT)).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("appears when the browser goes offline and hides when it reconnects", () => {
    render(<OfflineNotice />);
    expect(screen.queryByText(NOTICE_TEXT)).not.toBeInTheDocument();

    setOnline(false);
    act(() => {
      window.dispatchEvent(new Event("offline"));
    });

    expect(screen.getByRole("status")).toHaveTextContent(NOTICE_TEXT);

    setOnline(true);
    act(() => {
      window.dispatchEvent(new Event("online"));
    });

    expect(screen.queryByText(NOTICE_TEXT)).not.toBeInTheDocument();
  });

  it("shows immediately if the page loads while offline", () => {
    setOnline(false);
    render(<OfflineNotice />);

    expect(screen.getByRole("status")).toHaveTextContent(NOTICE_TEXT);
  });
});
