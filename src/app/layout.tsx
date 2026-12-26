import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk, Instrument_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const familjen = Familjen_Grotesk({ subsets: ["latin"], variable: "--font-familjen" });
const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  title: { default: "Tap&Cut | Hairdressers", template: "%s | Tap&Cut" },
  description: "Cuts, colour and styling at Tap&Cut. Choose a service, a stylist and a time, and book online.",
  openGraph: { title: "Tap&Cut", description: "Cuts, colour and styling. Book online.", type: "website" },
};

export const viewport: Viewport = { themeColor: "#0e2a33" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${familjen.variable} ${instrument.variable}`} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
