"use client";

import { T, useLang } from "@/lib/i18n";
import { HI } from "@/lib/hi";

const EN = "Nivesh AI provides educational analysis only and is not investment advice. We are not a SEBI-registered investment adviser or research analyst, and showing a stock or fund is not a recommendation. Past returns do not guarantee future returns. Investments in securities markets and mutual funds are subject to market risks; read all scheme-related documents carefully. Please consult a SEBI-registered adviser before investing.";

export default function Disclaimer() {
  const lang = useLang();
  return (
    <div className="rounded-xl border border-gold/25 bg-gold/[0.04] p-4 text-xs leading-relaxed text-muted">
      <span className="font-semibold text-gold-light"><T>Important:</T> </span>
      {lang === "hi" ? HI.DISCLAIMER : EN}
    </div>
  );
}
