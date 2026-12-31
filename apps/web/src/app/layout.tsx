import type { Metadata, Viewport } from "next";
import { ThemeProvider, themeInitScript } from "@/components/layout/ThemeProvider";
import { LocaleProvider } from "@/components/layout/LocaleProvider";
import { Navbar } from "@/components/layout/Navbar";
import { FloatingTelemetryHUD } from "@/components/layout/FloatingTelemetryHUD";
import { PageTransition } from "@/components/layout/PageTransition";
import { FluidCursor } from "@/components/layout/FluidCursor";
import { DemoGuidedTour } from "@/components/layout/DemoGuidedTour";
import { PwaServiceWorker } from "@/components/layout/PwaServiceWorker";
import { WorkspaceCommandPalette } from "@/components/navigation/WorkspaceCommandPalette";
import "./globals.css";

const CANONICAL_APP_URL =
  process.env.NEXT_PUBLIC_APP_URL || "https://brain.tinonurcahya.dev";

export const viewport: Viewport = {
  themeColor: "#fffcf8",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(CANONICAL_APP_URL),
  title: "BrainDrop AI — Your Second Brain, On-Device",
  description:
    "Privacy-first knowledge capture & research assistant powered by Chrome Built-in AI Gemini Nano and Gemini 3.8 Flash Hybrid Inference. Clip, organize, and synthesize your knowledge on-device.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "BrainDrop AI — Your Second Brain, On-Device",
    description:
      "Capture anything, forget nothing — a sovereign local-first workspace for your notes, constellation graph, and Leitner study cards.",
    url: CANONICAL_APP_URL,
    siteName: "BrainDrop AI",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "BrainDrop AI — Your Second Brain, On-Device",
    description:
      "Privacy-first knowledge vault powered by Chrome Built-in Gemini Nano, IndexedDB, and sanitized hybrid cloud synthesis.",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Serif:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Mona+Sans:ital,wght@0,400..700;1,400..700&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="bg-[var(--bg-primary)] text-[var(--text-primary)] antialiased min-h-screen flex flex-col">
        <ThemeProvider>
        <LocaleProvider>
        <FluidCursor />
        <Navbar />
        <main id="main-content" tabIndex={-1} className="flex-1 w-full pt-20 sm:pt-24 flex flex-col">
          <PageTransition>{children}</PageTransition>
        </main>
        <FloatingTelemetryHUD />
        <WorkspaceCommandPalette />
        <DemoGuidedTour />
        <PwaServiceWorker />
        </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
