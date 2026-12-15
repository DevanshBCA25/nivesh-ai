"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

export const PALETTE = ["#6366f1", "#f59e0b", "#10b981", "#ec4899", "#0ea5e9", "#8b5cf6", "#f97316", "#14b8a6"];

/** Donut of shares (weights add up to 1) with a legend beside it. */
export default function AllocationDonut({ items, title = "Where your money is", center, colors = PALETTE, stacked = false }: { items: { name: string; value: number }[]; title?: string; center?: string; colors?: string[]; stacked?: boolean }) {
  if (!items.length) return null;
  const total = items.reduce((a, b) => a + b.value, 0) || 1;
  return (
    <div className="card p-5" data-tilt>
      <div className="text-xs uppercase tracking-wider text-muted">{title}</div>
      <div className={`mt-2 grid grid-cols-1 items-center gap-4 ${stacked ? "" : "sm:grid-cols-[220px_minmax(0,1fr)]"}`}>
        <div className="relative h-52 min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={items} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="95%" paddingAngle={2} stroke="none" animationDuration={900}>
                {items.map((it, i) => <Cell key={it.name} fill={colors[i % colors.length]} />)}
              </Pie>
              <Tooltip formatter={(v, n) => [`${((Number(v) / total) * 100).toFixed(1)}%`, n]} />
            </PieChart>
          </ResponsiveContainer>
          {center && <div className="pointer-events-none absolute inset-0 grid place-items-center text-center font-display text-lg text-cream">{center}</div>}
        </div>
        <ul className="min-w-0 space-y-2 text-sm">
          {items.map((it, i) => (
            <li key={it.name} className="flex items-center gap-3">
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: colors[i % colors.length] }} />
              <span className="min-w-0 flex-1 truncate text-cream/90">{it.name}</span>
              <span className="tabular-nums text-muted">{((it.value / total) * 100).toFixed(1)}%</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
