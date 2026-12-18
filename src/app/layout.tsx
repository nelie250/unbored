import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import { OfflineNotice } from "@/components/OfflineNotice";
import { ServiceWorkerRegistrar } from "@/components/ServiceWorkerRegistrar";
import { SiteNav } from "@/components/SiteNav";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Unbored — stop scrolling, start something",
    template: "%s — Unbored",
  },
  description:
    "Unbored helps bored people stop scrolling and do something real. Get a random activity or let us help you pick one.",
};

export const viewport: Viewport = {
  themeColor: "#0f766e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col text-stone-900">
        <SiteNav />
        <OfflineNotice />
        {children}
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
