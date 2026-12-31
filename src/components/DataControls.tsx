"use client";

import { useCallback, useRef, useState } from "react";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import {
  SettingsRow,
  settingsCardClasses,
  settingsGroupClasses,
  settingsTitleClasses,
} from "@/components/SettingsSection";
import { dangerButtonClasses, secondaryButtonClasses } from "@/components/ui";
import { useBackup, type BackupMessage } from "@/hooks/useBackup";
import { describeRestore } from "@/lib/backup";

/** Side by side, also on phones. */
const buttonClasses = `${secondaryButtonClasses} max-sm:px-2 max-sm:text-sm max-sm:leading-tight`;

/** Everything on the settings page about the data on this device. */
export function DataControls() {
  const { message, chosen, download, choose, restore, setChosen, deleteAll } =
    useBackup();
  const [isDeleting, setIsDeleting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const cancel = useCallback(() => setChosen(null), [setChosen]);
  const keepAll = useCallback(() => setIsDeleting(false), []);

  return (
    <section className={`${settingsGroupClasses} sm:gap-4 sm:border-0 sm:p-0`}>
      <div className={`${settingsCardClasses} max-sm:contents sm:border-line`}>
        <h2 className={settingsTitleClasses}>Your data</h2>
        <SettingsRow title="Backup" description="Everything in one file.">
          <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
            <button type="button" onClick={download} className={buttonClasses}>
              Download a backup
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className={buttonClasses}
            >
              Restore from a backup
            </button>
          </div>
        </SettingsRow>
        {isDeleting ? null : (
          <Message
            message={message}
            // On phones it comes after the last button.
            className="max-sm:order-1 sm:not-empty:pt-4"
          />
        )}
      </div>
      <div
        className={`${settingsCardClasses} max-sm:contents sm:border-danger`}
      >
        <h2 className={`${settingsTitleClasses} hidden sm:block`}>
          Danger zone
        </h2>
        <SettingsRow
          title="Delete your data"
          description="Everything on this device will be gone for good."
        >
          <button
            type="button"
            onClick={() => setIsDeleting(true)}
            className={`${dangerButtonClasses} max-sm:text-sm sm:border-danger sm:bg-transparent`}
          >
            Delete all my Unbored data
          </button>
        </SettingsRow>
      </div>
      {/* The button opens it, so it needs no place of its own. */}
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        aria-label="Backup file"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          // So that the same file can be chosen again.
          event.target.value = "";
          if (file) {
            void choose(file);
          }
        }}
      />
      <ConfirmDialog
        open={chosen !== null}
        title="Restore this backup?"
        description={chosen ? describeRestore(chosen, new Date()) : ""}
        confirmLabel="Replace my data"
        cancelLabel="Keep what I have"
        onConfirm={restore}
        onCancel={cancel}
      />
      <ConfirmDialog
        open={isDeleting}
        title="Delete all your data?"
        description="Your history, streaks, saved activities, best results, games in progress and settings will be gone from this device for good. Download a backup first if you may want them back."
        confirmLabel="Delete everything"
        cancelLabel="Keep my data"
        onConfirm={() => {
          setIsDeleting(false);
          deleteAll();
        }}
        onCancel={keepAll}
      >
        <button
          type="button"
          onClick={download}
          className={`${secondaryButtonClasses} w-fit`}
        >
          Download a backup
        </button>
        <Message message={message?.isError ? null : message} />
      </ConfirmDialog>
    </section>
  );
}

/** Always there, so that screen readers announce what comes into it. */
function Message({
  message,
  className = "",
}: {
  message: BackupMessage | null;
  className?: string;
}) {
  return (
    <p
      aria-live="polite"
      className={`text-sm font-medium wrap-anywhere empty:-mt-2 sm:text-base sm:empty:m-0 ${className} ${message?.isError ? "text-danger" : "text-ink"}`}
    >
      {message?.text}
    </p>
  );
}
