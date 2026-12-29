import type { Metadata } from "next";

import { UnwindScreen } from "@/components/UnwindScreen";

export const metadata: Metadata = {
  title: "Unwind",
};

export default function UnwindPage() {
  return <UnwindScreen />;
}
