import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SettingsScreen } from "@/components/SettingsScreen";
import { createBackup } from "@/lib/backup";
import { downloadTextFile, openSettingsAfresh } from "@/lib/page";
import {
  readAllData,
  readSavedActivityIds,
  writeSavedActivityIds,
} from "@/lib/storage";

vi.mock("@/lib/page", () => ({
  downloadTextFile: vi.fn(),
  openSettingsAfresh: vi.fn(),
}));

const button = (name: string) => screen.getByRole("button", { name });
const choose = (text: string) =>
  fireEvent.change(screen.getByLabelText("Backup file"), {
    target: { files: [new File([text], "backup.json")] },
  });

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});

describe("DataControls", () => {
  it("downloads everything in a file with today's date", () => {
    writeSavedActivityIds(["word-scramble"]);
    render(<SettingsScreen />);
    fireEvent.click(button("Download a backup"));
    expect(downloadTextFile).toHaveBeenCalledOnce();
    const [name, text] = vi.mocked(downloadTextFile).mock.calls[0];
    expect(name).toMatch(/^unbored-backup-\d{4}-\d\d-\d\d\.json$/);
    expect(JSON.parse(text).data.saved).toEqual(["word-scramble"]);
    expect(screen.getByText(`Your backup is ${name}.`)).toBeInTheDocument();
  });

  it("restores only after a yes", async () => {
    writeSavedActivityIds(["word-scramble"]);
    const text = createBackup(readAllData(), new Date());
    writeSavedActivityIds([]);
    render(<SettingsScreen />);

    choose(text);
    expect(
      await screen.findByRole("dialog", { name: "Restore this backup?" }),
    ).toHaveAccessibleDescription(
      /0\shistory\sentries,\s1\ssaved,\sstreak\s0\sdays/,
    );
    fireEvent.click(button("Keep what I have"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(readSavedActivityIds()).toEqual([]);

    choose(text);
    await screen.findByRole("dialog");
    fireEvent.click(button("Replace my data"));
    expect(readSavedActivityIds()).toEqual(["word-scramble"]);
    expect(openSettingsAfresh).toHaveBeenCalledWith("restored");
  });

  it("explains why a file cannot be used, and changes nothing", async () => {
    writeSavedActivityIds(["word-scramble"]);
    render(<SettingsScreen />);
    for (const [text, message] of [
      ["", /is empty/],
      ['{"name":"x"}', /not an Unbored backup/],
      ['{"app":"unbored","version":1,', /is damaged/],
      [" ".repeat(2_000_001), /too large/],
    ] as const) {
      choose(text);
      await waitFor(() =>
        expect(screen.getByText(message)).toHaveAttribute(
          "aria-live",
          "polite",
        ),
      );
      expect(screen.getByText(/Nothing was changed/)).toBeInTheDocument();
      expect(screen.queryByRole("dialog")).toBeNull();
    }
    expect(readSavedActivityIds()).toEqual(["word-scramble"]);
    expect(openSettingsAfresh).not.toHaveBeenCalled();
  });
});
