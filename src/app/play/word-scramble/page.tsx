import type { Metadata } from "next";

import { WordScrambleScreen } from "@/components/games/WordScrambleScreen";

export const metadata: Metadata = {
  title: "Word Scramble",
};

export default function WordScramblePage() {
  return <WordScrambleScreen />;
}
