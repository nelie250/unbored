"use client";

import { useState } from "react";

import {
  BACKUP_PROBLEMS,
  MAX_BACKUP_BYTES,
  backupFileName,
  createBackup,
  parseBackup,
  type Backup,
} from "@/lib/backup";
import { downloadTextFile, openSettingsAfresh } from "@/lib/page";
import { deleteAllData, readAllData, replaceAllData } from "@/lib/storage";

export interface BackupMessage {
  text: string;
  isError: boolean;
}

/** Downloads a backup, restores one, and deletes everything. */
export function useBackup() {
  const [message, setMessage] = useState<BackupMessage | null>(null);
  /** A backup that was checked and waits for an answer. */
  const [chosen, setChosen] = useState<Backup | null>(null);

  function download() {
    const now = new Date();
    const name = backupFileName(now);
    downloadTextFile(name, createBackup(readAllData(), now));
    setMessage({ text: `Your backup is ${name}.`, isError: false });
  }

  async function choose(file: File) {
    setMessage(null);
    let problem: string = BACKUP_PROBLEMS["too-large"];
    if (file.size <= MAX_BACKUP_BYTES) {
      try {
        const result = parseBackup(await file.text());
        if (result.ok) {
          setChosen(result.backup);
          return;
        }
        problem = BACKUP_PROBLEMS[result.problem];
      } catch {
        problem = "This file could not be read. Nothing was changed.";
      }
    }
    setMessage({ text: problem, isError: true });
  }

  function restore() {
    if (chosen === null) {
      return;
    }
    setChosen(null);
    if (replaceAllData(chosen.data)) {
      openSettingsAfresh("restored");
    } else {
      setMessage({
        text: "There is no room for this backup on this device. Nothing was changed.",
        isError: true,
      });
    }
  }

  function deleteAll() {
    if (deleteAllData()) {
      openSettingsAfresh("deleted");
    } else {
      setMessage({
        text: "Your data could not be deleted from this device.",
        isError: true,
      });
    }
  }

  return {
    message,
    chosen,
    download,
    choose,
    restore,
    setChosen,
    deleteAll,
  };
}
