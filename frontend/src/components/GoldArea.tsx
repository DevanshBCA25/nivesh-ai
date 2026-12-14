"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function GoldArea({ data, label, prefix = "₹" }: { data: { d: string; v: number }[]; label: string; prefix?: string }) {
  return (
    <div className="card h-80 p-3 sm:p-4">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="goldFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity={0.45} />
              <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="d" tickLine={false} axisLine={false} minTickGap={60} />
          <YAxis tickLine={false} axisLine={false} domain={["auto", "auto"]} width={56} />
          <Tooltip formatter={(v) => [`${prefix}${Number(v).toFixed(2)}`, label]} labelStyle={{ color: "#64748b" }} itemStyle={{ color: "#4338ca" }} />
          <Area animationDuration={1100} type="monotone" dataKey="v" stroke="#6366f1" strokeWidth={2.2} fill="url(#goldFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
