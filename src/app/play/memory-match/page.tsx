import type { Metadata } from "next";

import { MemoryMatchScreen } from "@/components/games/MemoryMatchScreen";

export const metadata: Metadata = {
  title: "Memory Match",
};

export default function MemoryMatchPage() {
  return <MemoryMatchScreen />;
}
