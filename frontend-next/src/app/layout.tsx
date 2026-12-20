import type { Metadata, Viewport } from "next";
import { Inter_Tight, Inter, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const interTight = Inter_Tight({
  weight: ["500", "600"],
  subsets: ["latin"],
  variable: "--font-inter-tight",
  display: "swap",
});

const inter = Inter({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  weight: ["400", "500"],
  subsets: ["latin"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PROJECT GUARDIAN — GUARDIAN GIS",
  description:
    "PROJECT GUARDIAN (GUARDIAN GIS) — PLAN. COORDINATE. UNDERSTAND. UAV Mission Planning, Coordination & Geospatial Intelligence Platform",
};

export const viewport: Viewport = {
  themeColor: "#06080d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${interTight.variable} ${inter.variable} ${ibmPlexMono.variable} dark`}
    >
      <body className="bg-[var(--aurora-bg-void)] text-[var(--aurora-text-primary)] antialiased">
        {children}
      </body>
    </html>
  );
}
