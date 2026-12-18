import { ImageResponse } from "next/og";

import { AppIconArtwork } from "@/app/icon-artwork";

const SIZE = 512;

export function GET() {
  return new ImageResponse(<AppIconArtwork size={SIZE} />, {
    width: SIZE,
    height: SIZE,
  });
}
