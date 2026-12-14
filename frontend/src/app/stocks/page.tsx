"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { StockPreview } from "@/components/Previews";
import StockSearch from "@/components/StockSearch";
import { PageHeader } from "@/components/ui";

const POPULAR = ["RELIANCE", "TCS", "HDFCBANK", "INFY", "ITC", "M&M"];

export default function StocksPage() {
  const router = useRouter();
  const go = (s: string) => router.push(`/stocks/${encodeURIComponent(s)}`);
  return (
    <div className="max-w-5xl">
      <PageHeader eyebrow="Stocks" title="Stock health report">
        Returns vs Nifty 50, beta, volatility, 52-week range and risk level for any NSE-listed stock.
      </PageHeader>
      <StockSearch onPick={(h) => go(h.symbol)} />
      <div className="mt-3 flex flex-wrap gap-2">
        {POPULAR.map((s) => (
          <button key={s} onClick={() => go(s)} className="rounded-full border border-line px-3 py-1 text-xs text-muted hover:border-gold/50 hover:text-gold-light">{s}</button>
        ))}
      </div>
      <div className="mt-10"><StockPreview /></div>
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        <Link href="/compare" className="card p-5 hover:border-gold/40">
          <div className="font-display text-lg text-cream">Compare stocks</div>
          <p className="mt-1 text-sm text-muted">Put up to five stocks side by side.</p>
        </Link>
        <Link href="/screener" className="card p-5 hover:border-gold/40">
          <div className="font-display text-lg text-cream">Stock screener</div>
          <p className="mt-1 text-sm text-muted">Filter the whole market by return, risk and more.</p>
        </Link>
      </div>
    </div>
  );
}
