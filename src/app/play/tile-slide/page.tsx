import type { Metadata } from "next";

import { TileSlideScreen } from "@/components/games/TileSlideScreen";

export const metadata: Metadata = {
  title: "Tile Slide",
};

export default function TileSlidePage() {
  return <TileSlideScreen />;
}
