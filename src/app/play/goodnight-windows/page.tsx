import type { Metadata } from "next";

import { LightsScreen } from "@/components/games/LightsScreen";

export const metadata: Metadata = {
  title: "Goodnight Windows",
};

export default function GoodnightWindowsPage() {
  return <LightsScreen />;
}
