/** Stages of an activity card, from suggestion to completion. */
export type CardStatus = "suggested" | "in-progress" | "done";

/** Things the user can do to an activity card. */
export type CardAction = "accept" | "cancel" | "finish" | "new";

/**
 * Pure state machine for the activity card:
 *
 * - suggested -> in-progress via "accept"
 * - in-progress -> suggested via "cancel"
 * - in-progress -> done via "finish"
 * - any status -> suggested via "new" (a fresh suggestion)
 *
 * Actions that do not apply to the current status leave it unchanged.
 */
export function cardStatusReducer(
  status: CardStatus,
  action: CardAction,
): CardStatus {
  switch (action) {
    case "accept":
      return status === "suggested" ? "in-progress" : status;
    case "cancel":
      return status === "in-progress" ? "suggested" : status;
    case "finish":
      return status === "in-progress" ? "done" : status;
    case "new":
      return "suggested";
    default:
      return status;
  }
}
