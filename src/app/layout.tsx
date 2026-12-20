import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import { AmbientBackground } from "@/components/AmbientBackground";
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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fff7ed" },
    { media: "(prefers-color-scheme: dark)", color: "#0f0a1f" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col text-ink">
        <AmbientBackground />
        <SiteNav />
        <OfflineNotice />
        {children}
        <footer className="mx-auto w-full max-w-xl px-4 pt-4 pb-8 sm:px-6">
          <div className="rounded-2xl border border-line/50 bg-surface/70 px-4 py-3 text-center text-xs leading-relaxed text-muted shadow-card backdrop-blur-md">
            <p>
              Free, no sign-up. Your activities, saves and streak stay on this
              device.
            </p>
            <p className="mt-1">
              Psst — click or tap anywhere to ripple the background.
            </p>
          </div>
        </footer>
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
