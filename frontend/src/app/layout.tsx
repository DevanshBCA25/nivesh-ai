import type { Metadata } from "next";
import "./globals.css";
import Nav from "@/components/Nav";
import Disclaimer from "@/components/Disclaimer";

export const metadata: Metadata = {
  title: "Nivesh AI: Mutual fund aur SIP ko samjho",
  description: "Mutual funds aur SIP ka educational analysis, simple Hinglish mein. Investment advice nahi.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi-Latn" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <Nav />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
          {children}
          <Disclaimer />
        </main>
      </body>
    </html>
  );
}
