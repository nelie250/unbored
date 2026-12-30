import type { Metadata } from "next";

import { SudokuScreen } from "@/components/games/SudokuScreen";

export const metadata: Metadata = {
  title: "Mini Sudoku",
};

export default function MiniSudokuPage() {
  return <SudokuScreen />;
}
