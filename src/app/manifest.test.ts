import { describe, expect, it } from "vitest";

import manifest from "@/app/manifest";

describe("web app manifest", () => {
  const value = manifest();

  it("describes Unbored as a standalone app starting at home", () => {
    expect(value.name).toBe("Unbored");
    expect(value.short_name).toBe("Unbored");
    expect(value.description).toContain("Stop scrolling, start something.");
    expect(value.start_url).toBe("/");
    expect(value.display).toBe("standalone");
  });

  it("uses the warm cream background and violet theme colour", () => {
    expect(value.background_color).toBe("#fff7ed");
    expect(value.theme_color).toBe("#7c3aed");
  });

  it("lists 192, 512 and maskable PNG icons", () => {
    expect(value.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          src: "/icons/icon-192.png",
          sizes: "192x192",
          type: "image/png",
        }),
        expect.objectContaining({
          src: "/icons/icon-512.png",
          sizes: "512x512",
          type: "image/png",
        }),
        expect.objectContaining({
          src: "/icons/icon-maskable.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        }),
      ]),
    );
  });
});
