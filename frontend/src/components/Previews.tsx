"use client";

import Link from "next/link";
import { ChangePill, price } from "@/components/QuoteTable";
import { RiskBadge } from "@/components/RiskMeter";
import { Skeleton } from "@/components/ui";
import { T } from "@/lib/i18n";
import { useApi, type Quote, type RiskLevel } from "@/lib/api";
import { pct, tone } from "@/lib/format";

export const EXAMPLE_STOCKS = ["RELIANCE", "TCS", "HDFCBANK"];
export const EXAMPLE_FUNDS = [122639, 120716, 118989]; // Parag Parikh Flexi Cap, UTI Nifty 50 Index, HDFC Mid Cap (Direct, Growth)

export interface FundSummary {
  scheme_code: number; scheme_name: string | null; latest_nav: number | null;
  returns: { "1y": number | null; "3y": number | null }; risk: { level: RiskLevel; score: number | null }; error?: string;
}

function PreviewGrid({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <section>
      {title && <div className="eyebrow mb-3"><T>{title}</T></div>}
      <div className="stagger grid gap-4 sm:grid-cols-3">{children}</div>
    </section>
  );
}

function Bar52({ fromHigh }: { fromHigh: number | null | undefined }) {
  if (fromHigh === null || fromHigh === undefined) return null;
  const w = Math.max(4, Math.min(100, 100 + fromHigh * 200));
  return (
    <div className="mt-3">
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-900/10"><div className="h-full rounded-full bg-gradient-to-r from-gold-dark to-gold" style={{ width: `${w}%` }} /></div>
      <div className="mt-1 text-[11px] text-muted">{fromHigh > -0.005 ? "At its 52-week high" : `${pct(-fromHigh)} below 52-week high`}</div>
    </div>
  );
}

/** A few stock cards with real data, shown as soon as a page opens. */
export function StockPreview({ symbols = EXAMPLE_STOCKS, title = "Popular right now" }: { symbols?: string[]; title?: string }) {
  const { data } = useApi<{ results: Quote[] }>(`/stocks/quotes?symbols=${encodeURIComponent(symbols.join(","))}`);
  return (
    <PreviewGrid title={title}>
      {!data ? symbols.map((s) => <Skeleton key={s} className="h-40" />) : data.results.filter((q) => !q.error).map((q) => (
        <Link key={q.symbol} href={`/stocks/${encodeURIComponent(q.symbol)}`} className="card group block p-5" data-tilt>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="font-semibold text-gold-light">{q.symbol}</div>
              <div className="truncate text-xs text-muted">{q.name}</div>
            </div>
            {q.risk_level && <RiskBadge level={q.risk_level} />}
          </div>
          <div className="mt-4 flex items-end justify-between">
            <div className="font-display text-2xl text-cream">{price(q.close)}</div>
            <ChangePill pct={q.change_pct} />
          </div>
          <div className="mt-2 text-xs text-muted">1-year return <span className={tone(q.ret_1y)}>{pct(q.ret_1y)}</span></div>
          <Bar52 fromHigh={q.from_high} />
        </Link>
      ))}
    </PreviewGrid>
  );
}

/** A few fund cards with real data, shown as soon as a page opens. */
export function FundPreview({ codes = EXAMPLE_FUNDS, title = "Popular funds" }: { codes?: number[]; title?: string }) {
  const { data } = useApi<{ results: FundSummary[] }>(`/mf/summary?codes=${codes.join(",")}`);
  return (
    <PreviewGrid title={title}>
      {!data ? codes.map((c) => <Skeleton key={c} className="h-40" />) : data.results.filter((f) => !f.error).map((f) => (
        <Link key={f.scheme_code} href={`/mf/${f.scheme_code}`} className="card group block p-5" data-tilt>
          <div className="flex items-start justify-between gap-2">
            <div className="line-clamp-2 text-sm font-semibold text-cream">{f.scheme_name ?? f.scheme_code}</div>
            <RiskBadge level={f.risk.level} />
          </div>
          <div className="mt-4 text-xs text-muted">NAV</div>
          <div className="font-display text-2xl text-cream">{f.latest_nav !== null ? `₹${f.latest_nav.toFixed(2)}` : "—"}</div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-slate-900/5 p-2"><div className="text-muted">1 year</div><div className={`font-semibold ${tone(f.returns["1y"])}`}>{pct(f.returns["1y"])}</div></div>
            <div className="rounded-lg bg-slate-900/5 p-2"><div className="text-muted">3 yr / year</div><div className={`font-semibold ${tone(f.returns["3y"])}`}>{pct(f.returns["3y"])}</div></div>
          </div>
        </Link>
      ))}
    </PreviewGrid>
  );
}
