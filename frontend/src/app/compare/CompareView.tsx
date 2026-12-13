"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { RiskBadge } from "@/components/RiskMeter";
import StockSearch from "@/components/StockSearch";
import { ErrorNote, Loading, PageHeader } from "@/components/ui";
import { api, type CompareResult } from "@/lib/api";
import { pct } from "@/lib/format";

const COLORS = ["#e8cf8f", "#60a5fa", "#34d399", "#f472b6", "#a78bfa"];

export default function CompareView() {
  const initial = (useSearchParams().get("symbols") ?? "").split(",").filter(Boolean).slice(0, 5);
  const [symbols, setSymbols] = useState<string[]>(initial);
  const [years, setYears] = useState(1);
  const [data, setData] = useState<CompareResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (symbols.length < 2) return;
    let live = true;
    api<CompareResult>(`/stocks/compare?symbols=${encodeURIComponent(symbols.join(","))}&years=${years}`)
      .then((d) => { if (live) { setData(d); setError(null); } })
      .catch((e) => { if (live) setError(e.message); });
    return () => { live = false; };
  }, [symbols, years]);

  const shown = symbols.length >= 2 ? data : null;
  const rows: { label: string; get: (s: CompareResult["stocks"][number]) => string; hint: string }[] = [
    { label: "1-year return", get: (s) => pct(s.returns["1y"]), hint: "Last 12 months" },
    { label: "3-year (per year)", get: (s) => pct(s.returns["3y"]), hint: "Average per year" },
    { label: "Volatility", get: (s) => pct(s.volatility_1y), hint: "Lower means smoother" },
    { label: "Beta", get: (s) => s.beta_1y?.toFixed(2) ?? "—", hint: "Above 1 moves more than the market" },
    { label: "Worst fall", get: (s) => pct(s.max_drawdown), hint: "Biggest fall from a peak" },
    { label: "From 52-week high", get: (s) => pct(s.range_52w?.from_high), hint: "How far below the high today" },
  ];

  return (
    <div>
      <PageHeader eyebrow="Compare" title="Compare stocks side by side">Pick 2 to 5 NSE stocks.</PageHeader>
      {symbols.length < 5 && (
        <div className="max-w-md">
          <StockSearch placeholder="Add a stock…" onPick={(h) => !symbols.includes(h.symbol) && setSymbols([...symbols, h.symbol])} />
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {symbols.map((s, i) => (
          <span key={s} className="flex items-center gap-2 rounded-full border bg-white/[0.03] px-3 py-1 text-sm text-cream" style={{ borderColor: COLORS[i] }}>
            <span className="h-2 w-2 rounded-full" style={{ background: COLORS[i] }} />{s}
            <button aria-label={`Remove ${s}`} onClick={() => setSymbols(symbols.filter((x) => x !== s))} className="text-muted hover:text-rose-400">×</button>
          </span>
        ))}
      </div>

      {error && <div className="mt-4"><ErrorNote>{error}</ErrorNote></div>}
      {symbols.length >= 2 && !shown && !error && <div className="mt-6"><Loading text="Comparing…" /></div>}

      {shown && (
        <>
          <div className="card mt-6 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-muted">
                <tr className="border-b border-line"><th className="p-4"></th>{shown.stocks.map((s, i) => (
                  <th key={s.symbol} className="p-4"><Link href={`/stocks/${encodeURIComponent(s.symbol)}`} className="hover:underline" style={{ color: COLORS[i] }}>{s.symbol}</Link></th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => (
                  <tr key={r.label}>
                    <td className="p-4"><div className="text-cream">{r.label}</div><div className="text-xs text-muted">{r.hint}</div></td>
                    {shown.stocks.map((s) => <td key={s.symbol} className="p-4 text-cream/90">{r.get(s)}</td>)}
                  </tr>
                ))}
                <tr>
                  <td className="p-4 text-cream">Risk</td>
                  {shown.stocks.map((s) => <td key={s.symbol} className="p-4"><RiskBadge level={s.risk.level} /></td>)}
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-8 flex items-center gap-2 text-sm text-muted">
            Period:
            {[1, 3, 5].map((y) => (
              <button key={y} onClick={() => setYears(y)} className={`rounded-lg px-3 py-1 ${years === y ? "btn-gold" : "btn-ghost"}`}>{y}Y</button>
            ))}
          </div>
          <div className="card mt-3 h-80 p-3 sm:p-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={shown.chart}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="d" tickLine={false} axisLine={false} minTickGap={60} />
                <YAxis tickLine={false} axisLine={false} domain={["auto", "auto"]} width={45} />
                <Tooltip labelStyle={{ color: "#9aa3ad" }} />
                <Legend />
                {shown.stocks.map((s, i) => (
                  <Line key={s.symbol} isAnimationActive={false} type="monotone" dataKey={s.symbol} stroke={COLORS[i]} dot={false} strokeWidth={2} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-muted">
            {shown.chart_note} Based on past data, not a promise.
            {shown.chart.length > 0 && ` Chart covers ${shown.chart[0].d} to ${shown.chart[shown.chart.length - 1].d}.`}
          </p>
        </>
      )}
    </div>
  );
}
