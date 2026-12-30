import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import { AmbientBackground } from "@/components/AmbientBackground";
import { OfflineNotice } from "@/components/OfflineNotice";
import { ServiceWorkerRegistrar } from "@/components/ServiceWorkerRegistrar";
import { SkipLink } from "@/components/SkipLink";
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
  // Needed for the safe-area sizes that keep clear of the phone's home bar.
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#d6f1e1" },
    { media: "(prefers-color-scheme: dark)", color: "#0f3a2d" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col text-ink">
        <SkipLink />
        <AmbientBackground />
        <SiteNav />
        <OfflineNotice />
        {children}
        <footer className="site-footer mx-auto w-full max-w-2xl px-4 pt-4 pb-8 text-xs leading-relaxed text-muted sm:px-6">
          <p>
            Free, no sign-up. Your activities, saves and streak stay on this
            device.
          </p>
          <p className="mt-2">
            Psst — click or tap anywhere to ripple the background.
          </p>
        </footer>
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
