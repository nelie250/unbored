import type { GamePlay } from "@/types/games";

export interface HistoryEntry {
  id: string;
  /** The activity's id, or the game's page id for a finished game. */
  activityId: string;
  /** ISO timestamp of when the activity was completed. */
  completedAt: string;
  minutesSpent: number;
  finishedEarly: boolean;
  /** How the game went. Only on finished games; older entries never have it. */
  play?: GamePlay;
}

/** Data needed to record a new completion; the id and time are filled in. */
export interface HistoryDraft {
  activityId: string;
  minutesSpent: number;
  finishedEarly: boolean;
  play?: GamePlay;
  /** Defaults to now when omitted. */
  completedAt?: string;
}
