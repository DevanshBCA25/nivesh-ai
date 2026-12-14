"use client";

import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Row = { label: string; a: number | null; b: number | null };

/** Side-by-side bars of returns (as %). Green bars are gains, red bars are losses. */
export default function ReturnBars({ rows, aName, bName, title }: { rows: Row[]; aName: string; bName?: string; title: string }) {
  const data = rows
    .filter((r) => r.a !== null || r.b !== null)
    .map((r) => ({ label: r.label, a: r.a === null ? null : +(r.a * 100).toFixed(1), b: r.b === null ? null : +(r.b * 100).toFixed(1) }));
  if (!data.length) return null;
  const showB = !!bName && data.some((d) => d.b !== null);
  return (
    <div className="card p-4 sm:p-5" data-tilt>
      <div className="text-xs uppercase tracking-wider text-muted">{title}</div>
      <div className="mt-3 h-60">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 8, left: -8, bottom: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} />
            <YAxis tickLine={false} axisLine={false} unit="%" width={48} />
            <Tooltip formatter={(v, n) => [`${v}%`, n === "a" ? aName : bName]} cursor={{ fill: "rgb(99 102 241 / 0.06)" }} />
            {showB && <Legend formatter={(v) => (v === "a" ? aName : bName)} />}
            <Bar dataKey="a" fill="#10b981" radius={[8, 8, 3, 3]} animationDuration={900}>
              {data.map((d) => <Cell key={d.label} fill={(d.a ?? 0) >= 0 ? "url(#barUp)" : "url(#barDown)"} />)}
            </Bar>
            {showB && <Bar dataKey="b" fill="#a5b4fc" radius={[8, 8, 3, 3]} animationDuration={900} />}
            <defs>
              <linearGradient id="barUp" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10b981" /><stop offset="100%" stopColor="#059669" /></linearGradient>
              <linearGradient id="barDown" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f43f5e" /><stop offset="100%" stopColor="#e11d48" /></linearGradient>
            </defs>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-xs text-muted">Past returns. Based on past data, not a promise.</p>
    </div>
  );
}
