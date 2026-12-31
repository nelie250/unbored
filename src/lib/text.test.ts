import { describe, expect, it } from "vitest";

import { plainSpaces, together } from "@/lib/text";

describe("together", () => {
  it("leaves no place to break a line", () => {
    expect(together(5, "moves")).toBe("5\u00a0moves");
    expect(together(8, "of", 10, "words")).not.toMatch(/ /);
  });

  it("can be undone", () => {
    expect(plainSpaces(`in ${together(5, "moves")}`)).toBe("in 5 moves");
  });
});
