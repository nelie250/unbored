import type { Metadata } from "next";

import { HistoryScreen } from "@/components/HistoryScreen";

export const metadata: Metadata = {
  title: "History",
};

export default function HistoryPage() {
  return (
    <div className="flex flex-1 flex-col text-ink">
      <HistoryScreen />
    </div>
  );
}
