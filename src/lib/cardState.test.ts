import { describe, expect, it } from "vitest";

import {
  cardStatusReducer,
  type CardAction,
  type CardStatus,
} from "@/lib/cardState";

describe("cardStatusReducer", () => {
  it("starts suggested and moves to in-progress on accept", () => {
    expect(cardStatusReducer("suggested", "accept")).toBe("in-progress");
  });

  it("moves from in-progress back to suggested on cancel", () => {
    expect(cardStatusReducer("in-progress", "cancel")).toBe("suggested");
  });

  it("moves from in-progress to done on finish", () => {
    expect(cardStatusReducer("in-progress", "finish")).toBe("done");
  });

  it("starts over from any status on a new suggestion", () => {
    const statuses: CardStatus[] = ["suggested", "in-progress", "done"];

    for (const status of statuses) {
      expect(cardStatusReducer(status, "new")).toBe("suggested");
    }
  });

  it("ignores actions that do not apply to the current status", () => {
    expect(cardStatusReducer("suggested", "cancel")).toBe("suggested");
    expect(cardStatusReducer("suggested", "finish")).toBe("suggested");
    expect(cardStatusReducer("in-progress", "accept")).toBe("in-progress");
    expect(cardStatusReducer("done", "accept")).toBe("done");
    expect(cardStatusReducer("done", "cancel")).toBe("done");
    expect(cardStatusReducer("done", "finish")).toBe("done");
  });

  it("leaves unknown actions unchanged", () => {
    expect(
      cardStatusReducer("in-progress", "dance" as unknown as CardAction),
    ).toBe("in-progress");
  });

  it("supports a full suggested -> in-progress -> done -> suggested flow", () => {
    let status: CardStatus = "suggested";
    status = cardStatusReducer(status, "accept");
    expect(status).toBe("in-progress");
    status = cardStatusReducer(status, "finish");
    expect(status).toBe("done");
    status = cardStatusReducer(status, "new");
    expect(status).toBe("suggested");
  });

  it("supports accepting again after a cancel", () => {
    let status: CardStatus = "in-progress";
    status = cardStatusReducer(status, "cancel");
    expect(status).toBe("suggested");
    status = cardStatusReducer(status, "accept");
    expect(status).toBe("in-progress");
    status = cardStatusReducer(status, "finish");
    expect(status).toBe("done");
  });
});
