"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, ErrorNote, PageHeader } from "@/components/ui";
import { api, type SipResult } from "@/lib/api";
import { inr, inrShort, pct } from "@/lib/format";

const labels = { worst: "Weak case", average: "Average case", best: "Strong case" } as const;
const colors = { worst: "text-rose-600", average: "text-gold-light", best: "text-emerald-600" } as const;
const barColors = ["#f43f5e", "#6366f1", "#10b981"];

export default function SipCalculator() {
  const scheme = useSearchParams().get("scheme");
  const [monthly, setMonthly] = useState(5000);
  const [years, setYears] = useState(10);
  const [stepUp, setStepUp] = useState(0);
  const [target, setTarget] = useState<number | "">("");
  const [res, setRes] = useState<SipResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Show a worked example straight away (₹5,000 a month for 10 years); the form recalculates on submit.
  useEffect(() => {
    const body = { monthly: 5000, years: 10, step_up: 0, scheme_code: scheme ? Number(scheme) : null, target: null };
    api<SipResult>("/mf/sip", { method: "POST", body: JSON.stringify(body) }).then((r) => setRes((cur) => cur ?? r)).catch(() => {});
  }, [scheme]);

  async function calc(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null);
    try {
      const body = { monthly, years, step_up: stepUp / 100, scheme_code: scheme ? Number(scheme) : null, target: target === "" ? null : target };
      setRes(await api<SipResult>("/mf/sip", { method: "POST", body: JSON.stringify(body) }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const chart = res
    ? [{ name: "Invested", value: res.invested }, ...(["worst", "average", "best"] as const).map((k) => ({ name: labels[k], value: res.scenarios[k].value }))]
    : [];

  return (
    <div>
      <PageHeader eyebrow="SIP" title="SIP goal calculator">
        {scheme
          ? "Ranges come from this fund's own historical rolling returns."
          : "General assumption: 6% (weak), 11% (average) and 15% (strong) per year. Open a fund and use \"See SIP range\" for fund-specific numbers."}
      </PageHeader>

      <form onSubmit={calc} className="card grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
        <label className="text-sm text-muted">Monthly SIP (₹)
          <input type="number" min={100} value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} className="input mt-1.5" required />
        </label>
        <label className="text-sm text-muted">Years
          <input type="number" min={1} max={40} value={years} onChange={(e) => setYears(Number(e.target.value))} className="input mt-1.5" required />
        </label>
        <label className="text-sm text-muted">Yearly step-up (%)
          <input type="number" min={0} max={50} value={stepUp} onChange={(e) => setStepUp(Number(e.target.value))} className="input mt-1.5" />
        </label>
        <label className="text-sm text-muted">Goal amount (₹, optional)
          <input type="number" min={0} value={target} onChange={(e) => setTarget(e.target.value === "" ? "" : Number(e.target.value))} className="input mt-1.5" placeholder="e.g. 2000000" />
        </label>
        <button disabled={loading} className="btn-gold px-5 py-3 sm:col-span-2">{loading ? "Calculating…" : "Show the range"}</button>
      </form>

      {error && <div className="mt-4"><ErrorNote>{error}</ErrorNote></div>}

      {res && (
        <div className="mt-8 space-y-4">
          {res.scheme_name && <p className="text-sm text-muted">Fund: <span className="text-cream">{res.scheme_name}</span></p>}
          {res.note && <p className="text-sm text-amber-700/90">{res.note}</p>}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="card p-4"><div className="text-xs uppercase tracking-wider text-muted">You invest</div><div className="mt-2 font-display text-2xl text-cream">{inrShort(res.invested)}</div></div>
            {(["worst", "average", "best"] as const).map((k) => (
              <div key={k} className="card p-4">
                <div className="text-xs uppercase tracking-wider text-muted">{labels[k]}</div>
                <div className={`mt-2 font-display text-2xl ${colors[k]}`}>{inrShort(res.scenarios[k].value)}</div>
                <div className="mt-1 text-xs text-muted">{pct(res.scenarios[k].annual_rate)} per year</div>
              </div>
            ))}
          </div>

          <div className="card h-72 p-3 sm:p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis tickFormatter={(v) => inrShort(Number(v))} tickLine={false} axisLine={false} width={80} />
                <Tooltip formatter={(v) => inr(Number(v))} cursor={{ fill: "rgba(99,102,241,0.06)" }} itemStyle={{ color: "#4338ca" }} />
                <Bar dataKey="value" isAnimationActive={false} radius={[6, 6, 0, 0]}>
                  {chart.map((_, i) => <Cell key={i} fill={i === 0 ? "#94a3b8" : barColors[i - 1]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {res.goal && (
            <Card>
              <div className="text-sm text-muted">To reach <span className="text-cream">{inr(res.goal.target)}</span> you would need roughly this much every month:</div>
              <div className="mt-4 grid grid-cols-3 gap-3">
                {(["worst", "average", "best"] as const).map((k) => (
                  <div key={k}><div className="text-xs text-muted">{labels[k]}</div><div className={`font-display text-xl ${colors[k]}`}>{inr(res.goal!.monthly_needed[k])}</div></div>
                ))}
              </div>
            </Card>
          )}

          <p className="text-xs text-muted">
            {res.basis === "historical_rolling"
              ? "Weak / average / strong are the 10th / 50th / 90th percentile of this fund's past rolling returns."
              : "These are general assumptions, not data from any fund."} Based on past data, not a promise. Actual returns can be lower or higher.
          </p>
        </div>
      )}
    </div>
  );
}
