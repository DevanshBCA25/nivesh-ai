import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import Link from "next/link";
import Disclaimer from "@/components/Disclaimer";
import Nav from "@/components/Nav";
import { T } from "@/lib/i18n";
import TiltLayer from "@/components/TiltLayer";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap" });

export const metadata: Metadata = {
  title: "Nivesh AI · Clarity for Indian investors",
  description: "Research Indian mutual funds, SIPs and stocks with clear numbers, risk scores and plain-English explanations. Education only, not investment advice.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Nav />
        <TiltLayer />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">{children}</main>
        <footer className="border-t border-line bg-white/60 backdrop-blur">
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
            <Disclaimer />
            <p className="mt-6 text-xs text-muted">
              © Nivesh AI · Data: NSE, AMFI, mfapi.in · News: ET, Mint, Business Standard · <T>Built for learning, not for trading signals.</T> · <Link href="/about" className="text-gold-light hover:underline"><T>How we work &amp; our data</T></Link>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
