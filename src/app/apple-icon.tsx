import { ImageResponse } from "next/og";

import { AppIconArtwork } from "@/app/icon-artwork";

const SIZE = 180;

export const size = {
  width: SIZE,
  height: SIZE,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(<AppIconArtwork size={SIZE} />, {
    ...size,
  });
}
