"use client";

import { useEffect, useState } from "react";
import GoldArea from "@/components/GoldArea";
import { ErrorNote, Loading, PageHeader } from "@/components/ui";
import { api, type FxResult } from "@/lib/api";
import { signedPct, tone } from "@/lib/format";

export default function CurrenciesPage() {
  const [data, setData] = useState<FxResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [amount, setAmount] = useState("100");
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("INR");

  useEffect(() => {
    api<FxResult>("/markets/currencies").then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading text="Loading currency rates…" />;

  const inrPer: Record<string, number> = { INR: 1, ...Object.fromEntries(data.rates.map((r) => [r.code, r.inr])) };
  const codes = ["INR", ...data.rates.map((r) => r.code)];
  const result = (Number(amount) || 0) * inrPer[from] / inrPer[to];
  const fmt = (x: number) => x.toLocaleString("en-IN", { maximumFractionDigits: x < 1 ? 6 : 2 });

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Markets" title="Currencies">How many rupees one unit of each currency costs, with the change over time.</PageHeader>

      <section id="converter" className="card scroll-mt-24 p-5 sm:p-6">
        <div className="eyebrow">Currency converter</div>
        <div className="mt-4 grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto_1fr]">
          <label className="text-sm text-muted">Amount<input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} className="input mt-1.5" /></label>
          <label className="text-sm text-muted">From
            <select value={from} onChange={(e) => setFrom(e.target.value)} className="input mt-1.5">{codes.map((c) => <option key={c} value={c} className="bg-raised">{c}</option>)}</select>
          </label>
          <button onClick={() => { setFrom(to); setTo(from); }} className="btn-ghost h-[46px] px-4" aria-label="Swap currencies">⇄</button>
          <label className="text-sm text-muted">To
            <select value={to} onChange={(e) => setTo(e.target.value)} className="input mt-1.5">{codes.map((c) => <option key={c} value={c} className="bg-raised">{c}</option>)}</select>
          </label>
        </div>
        <p className="mt-5 font-display text-2xl text-cream sm:text-3xl">
          {fmt(Number(amount) || 0)} {from} = <span className="gold-text">{fmt(result)} {to}</span>
        </p>
        <p className="mt-1 text-xs text-muted">Reference rate on {data.as_of}. Banks, cards and money changers add their own margin.</p>
      </section>

      <div className="card overflow-x-auto">
        <table className="w-full whitespace-nowrap text-sm">
          <thead className="text-left text-xs uppercase tracking-wider text-muted">
            <tr className="border-b border-line"><th className="p-3">Currency</th><th className="p-3 text-right">₹ per unit</th><th className="p-3 text-right">1D</th><th className="p-3 text-right">1M</th><th className="p-3 text-right">1Y</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.rates.map((r) => (
              <tr key={r.code} className="hover:bg-white/[0.03]">
                <td className="p-3"><span className="font-semibold text-gold-light">{r.code}</span> <span className="text-muted">{r.name}</span></td>
                <td className="p-3 text-right tabular-nums text-cream">₹{fmt(r.inr)}</td>
                {(["change_1d", "change_1m", "change_1y"] as const).map((k) => <td key={k} className={`p-3 text-right tabular-nums ${tone(r[k])}`}>{signedPct(r[k], 2)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="-mt-6 text-xs text-muted">A positive change means the currency got more expensive in rupees (the rupee weakened against it).</p>

      {data.usd_inr_chart.length > 1 && (
        <div>
          <h2 className="mb-3 font-display text-xl text-cream">US dollar in rupees, past year</h2>
          <GoldArea data={data.usd_inr_chart} label="₹ per US$" />
        </div>
      )}
      <p className="text-xs text-muted">{data.note}</p>
    </div>
  );
}
