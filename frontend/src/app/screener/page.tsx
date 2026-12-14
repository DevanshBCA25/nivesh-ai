"use client";

import Link from "next/link";
import AllocationDonut from "@/components/AllocationDonut";
import { useCallback, useEffect, useState } from "react";
import { RiskBadge } from "@/components/RiskMeter";
import { ErrorNote, Loading, PageHeader } from "@/components/ui";
import { api, type ScreenRow } from "@/lib/api";
import { inrShort, pct, tone } from "@/lib/format";

type Filters = {
  ret_1y_min: string; ret_1y_max: string; volatility_1y_max: string; beta_1y_max: string;
  from_high_min: string; avg_turnover_min: string; risk: string[];
};
const EMPTY: Filters = { ret_1y_min: "", ret_1y_max: "", volatility_1y_max: "", beta_1y_max: "", from_high_min: "", avg_turnover_min: "10", risk: [] };

const PRESETS: { name: string; hint: string; f: Partial<Filters>; sort?: string; asc?: boolean }[] = [
  { name: "Steady movers", hint: "Low volatility, low beta", f: { volatility_1y_max: "25", beta_1y_max: "0.8", risk: ["Low", "Medium"] }, sort: "volatility_1y", asc: true },
  { name: "Near 52-week high", hint: "Within 5% of the high", f: { from_high_min: "-5" }, sort: "ret_1y" },
  { name: "Big fallers", hint: "Down 20%+ in a year", f: { ret_1y_max: "-20" }, sort: "ret_1y", asc: true },
  { name: "Strong 1-year run", hint: "Up 40%+ in a year", f: { ret_1y_min: "40" }, sort: "ret_1y" },
];

const COLS: { key: string; label: string; hint: string }[] = [
  { key: "last_close", label: "Price", hint: "Last closing price" },
  { key: "ret_3m", label: "3M", hint: "Return over 3 months" },
  { key: "ret_1y", label: "1Y", hint: "Return over 1 year" },
  { key: "volatility_1y", label: "Volatility", hint: "Yearly price swing" },
  { key: "beta_1y", label: "Beta", hint: "Move vs Nifty 50" },
  { key: "max_drawdown_1y", label: "Worst fall", hint: "Biggest 1-year fall" },
  { key: "from_high", label: "From high", hint: "Below 52-week high" },
  { key: "avg_turnover", label: "Daily value", hint: "Avg traded value" },
];

const pctParam = (v: string) => (v === "" ? null : String(Number(v) / 100));

export default function ScreenerPage() {
  const [f, setF] = useState<Filters>(EMPTY);
  const [sort, setSort] = useState("avg_turnover");
  const [asc, setAsc] = useState(false);
  const [rows, setRows] = useState<ScreenRow[] | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const query = useCallback((flt: Filters, s: string, a: boolean) => {
    const p = new URLSearchParams({ sort: s, asc: String(a), limit: "100" });
    const add = (k: string, v: string | null) => { if (v !== null && v !== "" && !Number.isNaN(Number(v))) p.set(k, v); };
    add("ret_1y_min", pctParam(flt.ret_1y_min));
    add("ret_1y_max", pctParam(flt.ret_1y_max));
    add("volatility_1y_max", pctParam(flt.volatility_1y_max));
    add("beta_1y_max", flt.beta_1y_max);
    add("from_high_min", pctParam(flt.from_high_min));
    add("avg_turnover_min", flt.avg_turnover_min === "" ? null : String(Number(flt.avg_turnover_min) * 1e7));
    if (flt.risk.length) p.set("risk", flt.risk.join(","));
    return api<{ results: ScreenRow[]; note: string }>(`/screener?${p}`)
      .then((d) => { setRows(d.results); setNote(d.note); })
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  function run(flt: Filters, s: string, a: boolean) {
    setLoading(true); setError(null);
    query(flt, s, a);
  }

  useEffect(() => { query(EMPTY, "avg_turnover", false); }, [query]);

  function sortBy(k: string) {
    const a = sort === k ? !asc : false;
    setSort(k); setAsc(a); run(f, k, a);
  }
  function preset(p: (typeof PRESETS)[number]) {
    const nf = { ...EMPTY, ...p.f };
    const s = p.sort ?? "avg_turnover"; const a = p.asc ?? false;
    setF(nf); setSort(s); setAsc(a); run(nf, s, a);
  }
  const num = (k: keyof Filters, label: string, unit: string, ph: string) => (
    <label className="text-xs text-muted">{label}
      <div className="relative mt-1">
        <input type="number" step="any" value={f[k] as string} placeholder={ph} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="input py-2 pr-10 text-sm" />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">{unit}</span>
      </div>
    </label>
  );
  const fmt = (r: ScreenRow, k: string) => {
    const v = r[k as keyof ScreenRow] as number | null;
    if (k === "last_close") return v === null ? "—" : `₹${v.toFixed(2)}`;
    if (k === "beta_1y") return v === null ? "—" : v.toFixed(2);
    if (k === "avg_turnover") return v === null ? "—" : inrShort(v);
    return pct(v);
  };

  return (
    <div>
      <PageHeader eyebrow="Screener" title="Stock screener">
        Filter NSE stocks by past numbers. Values update once a day after market close.
      </PageHeader>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button key={p.name} onClick={() => preset(p)} className="card px-4 py-2.5 text-left hover:border-gold/50">
            <div className="text-sm text-cream">{p.name}</div><div className="text-xs text-muted">{p.hint}</div>
          </button>
        ))}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); run(f, sort, asc); }} className="card mt-4 grid grid-cols-2 gap-3 p-5 md:grid-cols-4 lg:grid-cols-7">
        {num("ret_1y_min", "1Y return min", "%", "e.g. 10")}
        {num("ret_1y_max", "1Y return max", "%", "")}
        {num("volatility_1y_max", "Volatility max", "%", "e.g. 30")}
        {num("beta_1y_max", "Beta max", "", "e.g. 1")}
        {num("from_high_min", "From high at least", "%", "e.g. -10")}
        {num("avg_turnover_min", "Daily value min", "Cr", "e.g. 10")}
        <div className="text-xs text-muted">Risk
          <div className="mt-1 flex gap-1">
            {["Low", "Medium", "High"].map((l) => (
              <button type="button" key={l} onClick={() => setF({ ...f, risk: f.risk.includes(l) ? f.risk.filter((x) => x !== l) : [...f.risk, l] })}
                className={`flex-1 rounded-lg border px-1 py-2 text-xs ${f.risk.includes(l) ? "border-gold bg-gold/15 text-gold-light" : "border-line text-muted"}`}>{l}</button>
            ))}
          </div>
        </div>
        <div className="col-span-2 flex gap-2 md:col-span-4 lg:col-span-7">
          <button className="btn-gold px-5 py-2.5 text-sm">Apply filters</button>
          <button type="button" onClick={() => { setF(EMPTY); setSort("avg_turnover"); setAsc(false); run(EMPTY, "avg_turnover", false); }} className="btn-ghost px-5 py-2.5 text-sm">Reset</button>
        </div>
      </form>

      <div className="mt-6">
        {error && <ErrorNote>{error}</ErrorNote>}
        {loading && <Loading text="Screening…" />}
        {rows && !loading && (
          <>
            {rows.length > 0 && <div className="mb-5"><AllocationDonut title="Risk mix of these results" center={`${rows.length} stocks`}
              items={(["Low", "Medium", "High", "Unknown"] as const).map((l) => ({ name: `${l} risk`, value: rows.filter((r) => r.risk_level === l).length })).filter((x) => x.value > 0)} /></div>}
            <p className="mb-3 text-sm text-muted">{rows.length} stock{rows.length === 1 ? "" : "s"} match. Click a column to sort.</p>
            {rows.length === 0 ? (
              <p className="text-muted">No stocks match these filters. Try loosening them.</p>
            ) : (
              <div className="card overflow-x-auto">
                <table className="w-full whitespace-nowrap text-sm">
                  <thead className="text-left text-xs uppercase tracking-wider text-muted">
                    <tr className="border-b border-line">
                      <th className="p-3">Stock</th>
                      {COLS.map((c) => (
                        <th key={c.key} className="p-3" title={c.hint}>
                          <button onClick={() => sortBy(c.key)} className={`uppercase tracking-wider hover:text-gold-light ${sort === c.key ? "text-gold-light" : ""}`}>
                            {c.label}{sort === c.key ? (asc ? " ↑" : " ↓") : ""}
                          </button>
                        </th>
                      ))}
                      <th className="p-3">Risk</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {rows.map((r) => (
                      <tr key={r.symbol} className="hover:bg-indigo-50/70">
                        <td className="p-3">
                          <Link href={`/stocks/${encodeURIComponent(r.symbol)}`} className="font-semibold text-gold-light hover:underline">{r.symbol}</Link>
                          <div className="max-w-[14rem] truncate text-xs text-muted">{r.name}</div>
                        </td>
                        {COLS.map((c) => {
                          const v = r[c.key as keyof ScreenRow] as number | null;
                          const colored = ["ret_3m", "ret_1y"].includes(c.key);
                          return <td key={c.key} className={`p-3 ${colored ? tone(v) : "text-cream/90"}`}>{fmt(r, c.key)}</td>;
                        })}
                        <td className="p-3"><RiskBadge level={r.risk_level} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {note && <p className="mt-3 text-xs text-muted">{note} Data as of {rows[0]?.as_of ?? "—"}.</p>}
          </>
        )}
      </div>
    </div>
  );
}
