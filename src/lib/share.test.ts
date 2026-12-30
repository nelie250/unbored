import { describe, expect, it, vi } from "vitest";

import { shareText } from "@/lib/share";

const TEXT = "Unbored Daily";

function tools(share?: () => Promise<void>, copy = async () => {}) {
  const writeText = vi.fn(copy);
  return {
    writeText,
    navigator: {
      share: share && vi.fn(share),
      clipboard: { writeText } as unknown as Clipboard,
    },
  };
}

function failWith(name: string) {
  return async () => {
    throw new DOMException("No", name);
  };
}

describe("shareText", () => {
  it("shares the text and nothing else", async () => {
    const { navigator, writeText } = tools(async () => {});
    expect(await shareText(TEXT, navigator)).toBe("shared");
    expect(navigator.share).toHaveBeenCalledWith({ text: TEXT });
    expect(writeText).not.toHaveBeenCalled();
  });

  it("copies nothing when the share sheet is closed", async () => {
    const { navigator, writeText } = tools(failWith("AbortError"));
    expect(await shareText(TEXT, navigator)).toBe("cancelled");
    expect(writeText).not.toHaveBeenCalled();
  });

  it.each([
    ["there is no share sheet", undefined],
    ["the share sheet fails", failWith("NotAllowedError")],
  ])("copies the text when %s", async (_, share) => {
    const { navigator, writeText } = tools(share);
    expect(await shareText(TEXT, navigator)).toBe("copied");
    expect(writeText).toHaveBeenCalledWith(TEXT);
  });

  it("says so when copying fails or is not possible", async () => {
    const { navigator } = tools(undefined, failWith("NotAllowedError"));
    expect(await shareText(TEXT, navigator)).toBe("failed");
    expect(await shareText(TEXT, {})).toBe("failed");
  });
});
