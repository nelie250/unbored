import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Unbored",
    short_name: "Unbored",
    description:
      "Stop scrolling, start something. Get a random activity, or answer a few questions to find one.",
    start_url: "/",
    display: "standalone",
    background_color: "#d6f1e1",
    theme_color: "#0b6b4b",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
