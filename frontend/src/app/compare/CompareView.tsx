"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import StockSearch from "@/components/StockSearch";
import { api, type CompareResult, type RiskLevel } from "@/lib/api";
import { pct } from "@/lib/format";

const COLORS = ["#059669", "#2563eb", "#d97706", "#dc2626", "#7c3aed"];
const riskColor: Record<RiskLevel, string> = {
  Low: "text-emerald-700", Medium: "text-amber-600", High: "text-red-600", Unknown: "text-slate-500",
};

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
    { label: "1 saal return", get: (s) => pct(s.returns["1y"]), hint: "Pichhle 12 mahine" },
    { label: "3 saal (saalana)", get: (s) => pct(s.returns["3y"]), hint: "Har saal average" },
    { label: "Volatility", get: (s) => pct(s.volatility_1y), hint: "Kam = zyada smooth" },
    { label: "Beta", get: (s) => s.beta_1y?.toFixed(2) ?? "N/A", hint: "1 se zyada = market se zyada hilta hai" },
    { label: "Sabse buri giravat", get: (s) => pct(s.max_drawdown), hint: "Peak se sabse bada fall" },
    { label: "52-week high se", get: (s) => pct(s.range_52w?.from_high), hint: "Abhi high se kitna neeche" },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold">Stocks compare karo</h1>
      <p className="mt-1 text-slate-600">2 se 5 stocks chuno.</p>
      {symbols.length < 5 && (
        <div className="mt-4 max-w-md">
          <StockSearch placeholder="Stock jodo..." onPick={(h) => !symbols.includes(h.symbol) && setSymbols([...symbols, h.symbol])} />
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {symbols.map((s, i) => (
          <span key={s} className="flex items-center gap-1 rounded-full border px-3 py-1 text-sm" style={{ borderColor: COLORS[i] }}>
            {s}
            <button aria-label={`${s} hatao`} onClick={() => setSymbols(symbols.filter((x) => x !== s))} className="text-slate-400 hover:text-red-600">×</button>
          </span>
        ))}
      </div>

      {error && <p className="mt-3 text-red-600">{error}</p>}

      {shown && (
        <>
          <div className="mt-6 overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-500">
                <tr><th className="p-3"></th>{shown.stocks.map((s) => (
                  <th key={s.symbol} className="p-3"><Link href={`/stocks/${encodeURIComponent(s.symbol)}`} className="text-emerald-700 hover:underline">{s.symbol}</Link></th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {rows.map((r) => (
                  <tr key={r.label}>
                    <td className="p-3"><div>{r.label}</div><div className="text-xs text-slate-400">{r.hint}</div></td>
                    {shown.stocks.map((s) => <td key={s.symbol} className="p-3">{r.get(s)}</td>)}
                  </tr>
                ))}
                <tr>
                  <td className="p-3">Risk</td>
                  {shown.stocks.map((s) => <td key={s.symbol} className={`p-3 font-medium ${riskColor[s.risk.level]}`}>{s.risk.level}</td>)}
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex items-center gap-2 text-sm">
            Period:
            {[1, 3, 5].map((y) => (
              <button key={y} onClick={() => setYears(y)}
                className={`rounded px-3 py-1 ${years === y ? "bg-emerald-600 text-white" : "border"}`}>{y} saal</button>
            ))}
          </div>
          <div className="mt-2 h-80 rounded-lg border border-slate-200 bg-white p-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={shown.chart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="d" tick={{ fontSize: 11 }} minTickGap={60} />
                <YAxis tick={{ fontSize: 11 }} domain={["auto", "auto"]} width={45} />
                <Tooltip />
                <Legend />
                {shown.stocks.map((s, i) => (
                  <Line key={s.symbol} isAnimationActive={false} type="monotone" dataKey={s.symbol} stroke={COLORS[i]} dot={false} strokeWidth={2} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {shown.chart_note} Ye pichhla data hai, aage ka promise nahi.
            {shown.chart.length > 0 && ` Chart mein ${shown.chart[0].d} se ${shown.chart[shown.chart.length - 1].d} tak ka data hai.`}
          </p>
        </>
      )}
    </div>
  );
}
