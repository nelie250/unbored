import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter, Space_Mono } from "next/font/google";
import "./globals.css";

import { AmbientBackground } from "@/components/AmbientBackground";
import { OfflineNotice } from "@/components/OfflineNotice";
import { ServiceWorkerRegistrar } from "@/components/ServiceWorkerRegistrar";
import { SkipLink } from "@/components/SkipLink";
import { SiteNav } from "@/components/SiteNav";
import { ThemeSync } from "@/components/ThemeSync";
import { THEME_COLORS, themeScript } from "@/lib/settings";
import { SETTINGS_KEY } from "@/lib/storage";

/** Headings. */
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["700", "800"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

/** Labels and clocks. */
const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  subsets: ["latin"],
  weight: "700",
});

export const metadata: Metadata = {
  title: {
    default: "Unbored: stop scrolling, start something",
    template: "%s | Unbored",
  },
  description:
    "Unbored helps bored people stop scrolling and do something real. Get a random activity, or answer a few questions to find one.",
};

export const viewport: Viewport = {
  // Needed for the safe-area sizes that keep clear of the phone's home bar.
  viewportFit: "cover",
  // Light until `applyTheme` knows better. There are two for when it is Auto.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.light },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${inter.variable} ${spaceMono.variable} h-full antialiased`}
      // The script below can add a theme before React is there.
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: themeScript(SETTINGS_KEY) }}
        />
      </head>
      <body className="flex min-h-full flex-col text-ink">
        <ThemeSync />
        <SkipLink />
        <AmbientBackground />
        <SiteNav />
        <OfflineNotice />
        {children}
        <footer className="site-footer mx-auto w-full max-w-2xl px-4 pt-4 pb-8 text-xs leading-relaxed text-muted sm:px-6 lg:max-w-280">
          <p>Free, no account. Your data stays on this device.</p>
        </footer>
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
