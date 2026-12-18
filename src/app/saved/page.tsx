import type { Metadata } from "next";

import { SavedScreen } from "@/components/SavedScreen";

export const metadata: Metadata = {
  title: "Saved",
};

export default function SavedPage() {
  return (
    <div className="flex flex-1 flex-col text-stone-900">
      <SavedScreen />
    </div>
  );
}
