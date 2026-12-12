"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, type SipResult } from "@/lib/api";
import { inr, inrShort, pct } from "@/lib/format";

const labels = { worst: "Bura case", average: "Average case", best: "Achha case" } as const;
const barColors = ["#f87171", "#fbbf24", "#34d399"];

export default function SipCalculator() {
  const scheme = useSearchParams().get("scheme");
  const [monthly, setMonthly] = useState(5000);
  const [years, setYears] = useState(10);
  const [stepUp, setStepUp] = useState(0);
  const [target, setTarget] = useState<number | "">("");
  const [res, setRes] = useState<SipResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function calc(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null);
    try {
      const body = {
        monthly, years, step_up: stepUp / 100,
        scheme_code: scheme ? Number(scheme) : null,
        target: target === "" ? null : target,
      };
      setRes(await api<SipResult>("/mf/sip", { method: "POST", body: JSON.stringify(body) }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const chart = res
    ? [{ name: "Lagaya", value: res.invested },
       ...(["worst", "average", "best"] as const).map((k) => ({ name: labels[k], value: res.scenarios[k].value }))]
    : [];

  return (
    <div>
      <h1 className="text-2xl font-bold">SIP goal calculator</h1>
      <p className="mt-1 text-slate-600">
        {scheme ? "Is fund ke pichhle rolling returns se range nikaalenge." : "General assumption: 6% (bura), 11% (average), 15% (achha) saalana."}
      </p>

      <form onSubmit={calc} className="mt-4 grid gap-4 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2">
        <label className="text-sm">Har mahine SIP (₹)
          <input type="number" min={100} value={monthly} onChange={(e) => setMonthly(Number(e.target.value))}
            className="mt-1 w-full rounded border p-2" required />
        </label>
        <label className="text-sm">Kitne saal
          <input type="number" min={1} max={40} value={years} onChange={(e) => setYears(Number(e.target.value))}
            className="mt-1 w-full rounded border p-2" required />
        </label>
        <label className="text-sm">Har saal SIP badhao (%)
          <input type="number" min={0} max={50} value={stepUp} onChange={(e) => setStepUp(Number(e.target.value))}
            className="mt-1 w-full rounded border p-2" />
        </label>
        <label className="text-sm">Goal amount (₹, optional)
          <input type="number" min={0} value={target} onChange={(e) => setTarget(e.target.value === "" ? "" : Number(e.target.value))}
            className="mt-1 w-full rounded border p-2" placeholder="jaise 2000000" />
        </label>
        <button disabled={loading} className="rounded-lg bg-emerald-600 px-4 py-2 text-white sm:col-span-2">
          {loading ? "Calculate ho raha hai..." : "Range dekho"}
        </button>
      </form>

      {error && <p className="mt-3 text-red-600">{error}</p>}

      {res && (
        <div className="mt-6">
          {res.scheme_name && <p className="text-sm text-slate-500">Fund: {res.scheme_name}</p>}
          {res.note && <p className="text-sm text-amber-700">{res.note}</p>}
          <div className="mt-2 grid gap-4 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="text-sm text-slate-500">Aap lagaoge</div>
              <div className="text-xl font-semibold">{inrShort(res.invested)}</div>
            </div>
            {(["worst", "average", "best"] as const).map((k) => (
              <div key={k} className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="text-sm text-slate-500">{labels[k]} ({pct(res.scenarios[k].annual_rate)} saalana)</div>
                <div className="text-xl font-semibold">{inrShort(res.scenarios[k].value)}</div>
              </div>
            ))}
          </div>

          <div className="mt-4 h-64 rounded-lg border border-slate-200 bg-white p-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={(v) => inrShort(Number(v))} tick={{ fontSize: 11 }} width={80} />
                <Tooltip formatter={(v) => inr(Number(v))} />
                <Bar dataKey="value" isAnimationActive={false}>
                  {chart.map((_, i) => <Cell key={i} fill={i === 0 ? "#94a3b8" : barColors[i - 1]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {res.goal && (
            <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4 text-sm">
              <strong>{inr(res.goal.target)}</strong> ke goal ke liye har mahine lagbhag:
              <ul className="mt-2 space-y-1">
                {(["worst", "average", "best"] as const).map((k) => (
                  <li key={k}>{labels[k]}: <strong>{inr(res.goal!.monthly_needed[k])}</strong></li>
                ))}
              </ul>
            </div>
          )}

          <p className="mt-3 text-xs text-slate-500">
            {res.basis === "historical_rolling"
              ? "Bura/average/achha = is fund ke pichhle rolling returns ka 10th / 50th / 90th percentile."
              : "Ye general assumption hai, kisi fund ka data nahi."} Asli return isse kam ya zyada ho sakta hai.
          </p>
        </div>
      )}
    </div>
  );
}
