"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { IndexMove } from "@/lib/api";

/** Horizontal bars of today's sector index moves, best at the top. */
export default function SectorChart({ sectors }: { sectors: IndexMove[] }) {
  const data = sectors
    .filter((s) => s.change_pct !== null)
    .map((s) => ({ name: s.name.replace(/^Nifty /, "").replace(" Index", ""), v: +((s.change_pct ?? 0) * 100).toFixed(2) }))
    .sort((a, b) => b.v - a.v);
  if (!data.length) return null;
  return (
    <div className="card p-5" data-tilt>
      <div className="text-xs uppercase tracking-wider text-muted">Sector moves today</div>
      <div className="mt-3" style={{ height: Math.max(180, data.length * 24) }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
            <XAxis type="number" unit="%" tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="name" width={110} tickLine={false} axisLine={false} interval={0} />
            <Tooltip formatter={(v) => [`${v}%`, "Change"]} cursor={{ fill: "rgb(99 102 241 / 0.06)" }} />
            <Bar dataKey="v" radius={[0, 6, 6, 0]} animationDuration={900}>
              {data.map((d) => <Cell key={d.name} fill={d.v >= 0 ? "#10b981" : "#f43f5e"} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
