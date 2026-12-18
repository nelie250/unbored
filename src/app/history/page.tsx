import type { Metadata } from "next";

import { HistoryScreen } from "@/components/HistoryScreen";

export const metadata: Metadata = {
  title: "History",
};

export default function HistoryPage() {
  return (
    <div className="flex flex-1 flex-col bg-stone-50 text-stone-900">
      <HistoryScreen />
    </div>
  );
}
