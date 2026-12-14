"use client";

import Link from "next/link";
import { ChangePill } from "@/components/QuoteTable";
import Sparkline from "@/components/Sparkline";
import { Skeleton } from "@/components/ui";
import { useApi, type MarketOverview } from "@/lib/api";

/** Floating 3D panel in the hero with real index data: the first thing a visitor sees moves. */
export default function HeroStage() {
  const { data } = useApi<MarketOverview>("/markets/overview");
  const main = data?.indices.slice(0, 3) ?? [];
  const b = data?.breadth;
  const total = b ? b.advances + b.declines + b.unchanged || 1 : 1;
  return (
    <div className="stage relative mx-auto w-full max-w-md lg:max-w-none">
      <div className="orb left-[-1.5rem] top-[-1rem] h-16 w-16" />
      <div className="orb right-2 bottom-[-1.5rem] h-10 w-10 [animation-delay:-3s] [background:radial-gradient(circle_at_30%_30%,#fff,#fcd34d_30%,#f59e0b_70%)]" />
      <div className="stage-inner">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div className="eyebrow">Market pulse</div>
            <span className="text-xs text-muted">{data?.as_of ?? "…"}</span>
          </div>
          <div className="mt-4 space-y-3">
            {!data ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />) : main.map((i) => (
              <Link key={i.name} href="/markets" className="depth-1 grid grid-cols-[1fr_5.5rem_auto] items-center gap-3 rounded-xl bg-white/80 p-3 shadow-sm ring-1 ring-line transition hover:ring-gold/40">
                <div className="min-w-0">
                  <div className="truncate text-xs text-muted">{i.name}</div>
                  <div className="font-display text-lg text-cream">{i.close.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</div>
                </div>
                <div className="h-9">{i.chart && i.chart.length > 1 && <Sparkline data={i.chart} up={i.chart[i.chart.length - 1].v >= i.chart[0].v} />}</div>
                <ChangePill pct={i.change_pct} />
              </Link>
            ))}
          </div>
          {b && (
            <div className="depth-2 mt-4 rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-4 text-white shadow-xl shadow-violet-500/30">
              <div className="text-[11px] uppercase tracking-widest text-white/80">Market breadth</div>
              <div className="mt-1 font-display text-2xl">{b.advances} up · {b.declines} down</div>
              <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-white/25">
                <div className="bg-emerald-300" style={{ width: `${(b.advances / total) * 100}%` }} />
                <div className="bg-rose-300" style={{ width: `${(b.declines / total) * 100}%`, marginLeft: "auto" }} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
