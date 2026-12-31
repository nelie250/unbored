/** What happened just before Settings was opened afresh. */
export type SettingsDone = "restored" | "deleted";

/**
 * Loads Settings again from the start. Next.js keeps pages in memory, and a
 * game on one of those would otherwise bring back data that was replaced.
 */
export function openSettingsAfresh(done: SettingsDone): void {
  window.location.replace(`/settings?done=${done}`);
}

/** Lets the browser save a text file. */
export function downloadTextFile(name: string, text: string): void {
  const url = URL.createObjectURL(
    new Blob([text], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  // Some browsers start reading a moment later.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
