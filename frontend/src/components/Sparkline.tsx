"use client";

import { Area, AreaChart, ResponsiveContainer, YAxis } from "recharts";

export default function Sparkline({ data, up }: { data: { d: string; v: number }[]; up: boolean }) {
  const color = up ? "#10b981" : "#f43f5e";
  const id = `sp-${up ? "up" : "down"}`;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <YAxis hide domain={["dataMin", "dataMax"]} />
        <Area isAnimationActive={false} type="monotone" dataKey="v" stroke={color} strokeWidth={1.6} fill={`url(#${id})`} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
