import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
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

  it("deletes everything only after a yes, and offers a backup first", () => {
    writeSavedActivityIds(["word-scramble"]);
    localStorage.setItem("unbored:v0:old", "1");
    localStorage.setItem("other-app", "stays");
    render(<SettingsScreen />);
    const opener = button("Delete all my Unbored data");

    opener.focus();
    fireEvent.click(opener);
    const dialog = screen.getByRole("dialog", {
      name: "Delete all your data?",
    });
    expect(dialog).toHaveAccessibleDescription(/Download a backup first/);
    expect(button("Keep my data")).toHaveFocus();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Download a backup" }),
    );
    expect(downloadTextFile).toHaveBeenCalledOnce();
    expect(within(dialog).getByText(/^Your backup is/)).toBeInTheDocument();
    fireEvent.click(button("Keep my data"));
    expect(opener).toHaveFocus();
    expect(readSavedActivityIds()).toEqual(["word-scramble"]);

    fireEvent.click(opener);
    fireEvent.click(button("Delete everything"));
    expect({ ...localStorage }).toEqual({ "other-app": "stays" });
    expect(openSettingsAfresh).toHaveBeenCalledWith("deleted");
  });

  it("says so when the data cannot be deleted", () => {
    writeSavedActivityIds(["word-scramble"]);
    render(<SettingsScreen />);
    const removing = vi
      .spyOn(Storage.prototype, "removeItem")
      .mockImplementation(() => {
        throw new DOMException("no", "SecurityError");
      });
    fireEvent.click(button("Delete all my Unbored data"));
    fireEvent.click(button("Delete everything"));
    removing.mockRestore();
    expect(screen.getByText(/could not be deleted/)).toBeInTheDocument();
    expect(openSettingsAfresh).not.toHaveBeenCalled();
  });
});
