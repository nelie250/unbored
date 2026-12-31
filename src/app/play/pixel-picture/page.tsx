import type { Metadata } from "next";

import { PixelPictureScreen } from "@/components/games/PixelPictureScreen";

export const metadata: Metadata = {
  title: "Pixel Picture",
};

export default function PixelPicturePage() {
  return <PixelPictureScreen />;
}
