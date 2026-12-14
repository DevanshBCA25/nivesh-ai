"use client";

import { useEffect, useState } from "react";
import { ErrorNote, Loading } from "@/components/ui";
import { api, type IndicesResult, type PeriodKey } from "@/lib/api";
import { signedPct, tone } from "@/lib/format";

const PERIODS: { key: PeriodKey; label: string }[] = [
  { key: "1d", label: "1D" }, { key: "1w", label: "1W" }, { key: "1m", label: "1M" }, { key: "3m", label: "3M" },
  { key: "1y", label: "1Y" }, { key: "3y", label: "3Y*" }, { key: "5y", label: "5Y*" },
];

export default function IndexTable({ group, search = false, decimals = 2 }: { group: "all" | "broad" | "sectors" | "bonds"; search?: boolean; decimals?: number }) {
  const [data, setData] = useState<IndicesResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ key: PeriodKey | "name"; asc: boolean }>({ key: group === "sectors" ? "1d" : "name", asc: group !== "sectors" });

  useEffect(() => {
    api<IndicesResult>(`/markets/indices?group=${group}`).then(setData).catch((e) => setError(e.message));
  }, [group]);

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading text="Loading indices…" />;

  let rows = data.indices.filter((r) => r.name.toLowerCase().includes(q.trim().toLowerCase()));
  if (!(group !== "all" && sort.key === "name")) {
    rows = [...rows].sort((a, b) => {
      const va = sort.key === "name" ? a.name : a.returns[sort.key] ?? -Infinity;
      const vb = sort.key === "name" ? b.name : b.returns[sort.key] ?? -Infinity;
      return (va < vb ? -1 : va > vb ? 1 : 0) * (sort.asc ? 1 : -1);
    });
  }
  const click = (key: PeriodKey | "name") => setSort({ key, asc: sort.key === key ? !sort.asc : key === "name" });

  return (
    <div>
      {search && <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter indices, e.g. bank, midcap, momentum…" className="input mb-4 max-w-md" />}
      <div className="card overflow-x-auto">
        <table className="w-full whitespace-nowrap text-sm">
          <thead className="text-left text-xs uppercase tracking-wider text-muted">
            <tr className="border-b border-line">
              <th className="p-3"><button onClick={() => click("name")} className="uppercase tracking-wider hover:text-gold-light">Index</button></th>
              <th className="p-3 text-right">Close</th>
              {PERIODS.map((p) => (
                <th key={p.key} className="p-3 text-right">
                  <button onClick={() => click(p.key)} className={`uppercase tracking-wider hover:text-gold-light ${sort.key === p.key ? "text-gold-light" : ""}`}>
                    {p.label}{sort.key === p.key ? (sort.asc ? " ↑" : " ↓") : ""}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.name} className="hover:bg-white/[0.03]">
                <td className="p-3 text-cream">{r.name}</td>
                <td className="p-3 text-right tabular-nums text-cream/90">{r.close.toLocaleString("en-IN", { maximumFractionDigits: decimals })}</td>
                {PERIODS.map((p) => <td key={p.key} className={`p-3 text-right tabular-nums ${tone(r.returns[p.key])}`}>{signedPct(r.returns[p.key])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">Closing values as of {data.as_of}. {data.note} *Per year.</p>
    </div>
  );
}
