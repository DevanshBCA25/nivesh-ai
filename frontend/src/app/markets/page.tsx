"use client";

import Link from "next/link";
import { useState } from "react";
import QuoteTable, { ChangePill } from "@/components/QuoteTable";
import AllocationDonut from "@/components/AllocationDonut";
import SectorChart from "@/components/SectorChart";
import Sparkline from "@/components/Sparkline";
import { ErrorNote, PageHeader, StatSkeleton } from "@/components/ui";
import { useApi, type MarketOverview, type Quote } from "@/lib/api";
import { signedPct, tone } from "@/lib/format";

const TABS = [
  { key: "gainers", label: "Top gainers" },
  { key: "losers", label: "Top losers" },
  { key: "most_active", label: "Most active" },
  { key: "at_52w_high", label: "At 52-week high" },
] as const;

export default function MarketsPage() {
  const { data, error } = useApi<MarketOverview>("/markets/overview");
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("gainers");

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <StatSkeleton title="Indian markets today" />;

  const b = data.breadth;
  const total = b.advances + b.declines + b.unchanged || 1;
  const rows: Quote[] = tab === "at_52w_high"
    ? data.at_52w_high.map((r) => ({ symbol: r.symbol, name: r.name, close: r.last_close, change: null, change_pct: null, turnover: r.avg_turnover }))
    : data[tab];
  const maxSector = Math.max(...data.sectors.map((s) => Math.abs(s.change_pct ?? 0)), 0.001);

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Markets" title="Indian markets today">
        Closing levels for {data.as_of}. {data.note}
      </PageHeader>

      <div className="stagger grid grid-cols-2 gap-3 lg:grid-cols-3">
        {data.indices.map((i) => {
          return (
            <div key={i.name} className="card overflow-hidden p-4 sm:p-5" data-tilt>
              <div className="flex items-start justify-between gap-2">
                <div className="text-sm text-muted">{i.name}</div>
                <ChangePill pct={i.change_pct} />
              </div>
              <div className="mt-2 font-display text-2xl text-cream sm:text-3xl">{i.close.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</div>
              <div className={`text-xs ${tone(i.change)}`}>{i.change === null ? "" : `${i.change > 0 ? "+" : ""}${i.change.toFixed(2)} pts`}</div>
              {i.chart && i.chart.length > 1 && <div className="-mx-1 mt-3 h-12"><Sparkline data={i.chart} up={i.chart[i.chart.length - 1].v >= i.chart[0].v} /></div>}
              {i.chart && i.chart.length > 1 && <div className="mt-1 text-[10px] uppercase tracking-wider text-muted">1-year trend</div>}
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <AllocationDonut title="Advances vs declines" center={`${b.advances + b.declines + b.unchanged} stocks`} colors={["#10b981", "#f43f5e", "#94a3b8"]}
          items={[{ name: "Closed higher", value: b.advances }, { name: "Closed lower", value: b.declines }, { name: "Unchanged", value: b.unchanged }]} />
        <SectorChart sectors={data.sectors} />
      </div>

      <div className="card p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="text-xs uppercase tracking-wider text-muted">Market breadth</div>
          <div className="text-sm text-muted">
            <span className="text-emerald-600">{b.advances} up</span> · <span className="text-rose-600">{b.declines} down</span> · {b.unchanged} unchanged
          </div>
        </div>
        <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-slate-900/10">
          <div className="bg-emerald-400" style={{ width: `${(b.advances / total) * 100}%` }} />
          <div className="bg-slate-400/60" style={{ width: `${(b.unchanged / total) * 100}%` }} />
          <div className="bg-rose-400" style={{ width: `${(b.declines / total) * 100}%` }} />
        </div>
        <p className="mt-2 text-xs text-muted">How many NSE stocks closed higher vs lower than the day before.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="min-w-0">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {TABS.map((t) => (
              <button key={t.key} onClick={() => setTab(t.key)} className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm ${tab === t.key ? "btn-gold" : "btn-ghost"}`}>{t.label}</button>
            ))}
          </div>
          <div className="card mt-3 overflow-x-auto">
            {rows.length ? <QuoteTable rows={rows} /> : <p className="p-4 text-sm text-muted">No stocks in this list today.</p>}
          </div>
          <p className="mt-2 text-xs text-muted">
            {tab === "at_52w_high" ? "Closed at their highest level of the past year (traded value is the 90-day daily average)." : "Gainers and losers only include stocks with at least ₹5 crore traded in the day. ETFs are excluded."}
          </p>
        </section>

        <section className="min-w-0">
          <div className="card p-5">
            <div className="text-xs uppercase tracking-wider text-muted">Sectors today</div>
            <ul className="mt-4 space-y-2.5">
              {data.sectors.map((s) => {
                const v = s.change_pct ?? 0;
                return (
                  <li key={s.name} className="grid grid-cols-[1fr_5rem_3.5rem] items-center gap-2 text-sm">
                    <span className="truncate text-cream/90">{s.name.replace(/^Nifty /, "").replace(" Index", "")}</span>
                    <span className="flex h-2 justify-start overflow-hidden rounded-full bg-slate-900/10">
                      <span className={v >= 0 ? "bg-emerald-400" : "bg-rose-400"} style={{ width: `${(Math.abs(v) / maxSector) * 100}%` }} />
                    </span>
                    <span className={`text-right text-xs tabular-nums ${tone(v)}`}>{signedPct(v, 2)}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Link href="/screener" className="card p-4 text-sm text-cream hover:border-gold/50">Stock screener →</Link>
            <Link href="/watchlists" className="card p-4 text-sm text-cream hover:border-gold/50">My watchlists →</Link>
          </div>
          <p className="mt-3 text-xs text-muted">Index levels use NSE closing values. These are past moves, not a forecast.</p>
        </section>
      </div>
    </div>
  );
}
