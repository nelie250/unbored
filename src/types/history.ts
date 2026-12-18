export interface HistoryEntry {
  id: string;
  activityId: string;
  /** ISO timestamp of when the activity was completed. */
  completedAt: string;
  minutesSpent: number;
  finishedEarly: boolean;
}

/** Data needed to record a new completion; the id and time are filled in. */
export interface HistoryDraft {
  activityId: string;
  minutesSpent: number;
  finishedEarly: boolean;
  /** Defaults to now when omitted. */
  completedAt?: string;
}
