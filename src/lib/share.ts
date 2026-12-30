export type ShareOutcome = "shared" | "cancelled" | "copied" | "failed";

type ShareTools = Partial<Pick<Navigator, "share" | "clipboard">>;

function isAbort(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    error.name === "AbortError"
  );
}

/**
 * Shares text with the device's own share sheet, or copies it when there is no
 * share sheet or it does not work. Closing the sheet copies nothing.
 */
export async function shareText(
  text: string,
  { share, clipboard }: ShareTools,
): Promise<ShareOutcome> {
  if (share) {
    try {
      await share({ text });
      return "shared";
    } catch (error) {
      if (isAbort(error)) {
        return "cancelled";
      }
    }
  }
  try {
    if (!clipboard) {
      return "failed";
    }
    await clipboard.writeText(text);
    return "copied";
  } catch {
    return "failed";
  }
}
