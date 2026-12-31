import type { Metadata } from "next";

import { SettingsScreen } from "@/components/SettingsScreen";

export const metadata: Metadata = {
  title: "Settings",
};

export default function SettingsPage() {
  return (
    <div className="flex flex-1 flex-col text-ink">
      <SettingsScreen />
    </div>
  );
}
