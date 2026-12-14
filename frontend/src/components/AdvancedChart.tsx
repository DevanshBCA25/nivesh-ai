"use client";

import { useMemo, useState } from "react";
import { Area, Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DailyPoint } from "@/lib/api";
import { signedPct, tone } from "@/lib/format";

const RANGES: [string, number][] = [["1M", 21], ["3M", 63], ["6M", 126], ["1Y", 252], ["3Y", 756], ["5Y", 1260], ["Max", Infinity]];

function sma(values: number[], n: number) {
  const out: (number | null)[] = [];
  let sum = 0;
  values.forEach((v, i) => {
    sum += v;
    if (i >= n) sum -= values[i - n];
    out.push(i >= n - 1 ? sum / n : null);
  });
  return out;
}

export default function AdvancedChart({ daily, symbol }: { daily: DailyPoint[]; symbol: string }) {
  const [range, setRange] = useState("1Y");
  const [ma50, setMa50] = useState(true);
  const [ma200, setMa200] = useState(false);
  const [nifty, setNifty] = useState(false);
  const [volume, setVolume] = useState(true);

  const full = useMemo(() => {
    const vals = daily.map((p) => p.v);
    const a = sma(vals, 50), b = sma(vals, 200);
    return daily.map((p, i) => ({ ...p, ma50: a[i], ma200: b[i] }));
  }, [daily]);

  const days = RANGES.find(([k]) => k === range)![1];
  const data = useMemo(() => {
    const slice = full.slice(Number.isFinite(days) ? -days : 0);
    const base = slice.find((p) => p.n)?.n, start = slice[0]?.v;
    return slice.map((p) => ({ ...p, nifty: base && p.n ? (p.n / base) * start : null }));
  }, [full, days]);

  const first = data[0]?.v, last = data[data.length - 1]?.v;
  const change = first && last ? last / first - 1 : null;
  const niftyChange = data.length && data[0].n && data[data.length - 1].n ? data[data.length - 1].n! / data[0].n! - 1 : null;
  const toggle = (on: boolean, set: (v: boolean) => void, label: string, color: string) => (
    <button onClick={() => set(!on)} className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${on ? "border-gold/60 text-cream" : "border-line text-muted"}`}>
      <span className="h-2 w-2 rounded-full" style={{ background: on ? color : "transparent", border: `1px solid ${color}` }} />{label}
    </button>
  );

  return (
    <div className="card p-3 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1">
          {RANGES.map(([k]) => (
            <button key={k} onClick={() => setRange(k)} className={`rounded-md px-2.5 py-1 text-xs ${range === k ? "bg-gold/20 text-gold-light" : "text-muted hover:text-cream"}`}>{k}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {toggle(ma50, setMa50, "50-day avg", "#0ea5e9")}
          {toggle(ma200, setMa200, "200-day avg", "#ec4899")}
          {toggle(nifty, setNifty, "vs Nifty 50", "#8b5cf6")}
          {toggle(volume, setVolume, "Volume", "#64748b")}
        </div>
      </div>
      <div className="mt-2 text-sm text-muted">
        {range}: <span className={tone(change)}>{signedPct(change)}</span>
        {niftyChange !== null && <> · Nifty 50 <span className={tone(niftyChange)}>{signedPct(niftyChange)}</span></>}
      </div>
      <div className="mt-3 h-80 sm:h-96">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 6, right: 4, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="advFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="d" tickLine={false} axisLine={false} minTickGap={60} />
            <YAxis yAxisId="p" tickLine={false} axisLine={false} domain={["auto", "auto"]} width={56} />
            <YAxis yAxisId="v" hide domain={[0, (max: number) => max * 4]} />
            <Tooltip labelStyle={{ color: "#64748b" }} formatter={(v, name) => name === "Volume" ? [Number(v).toLocaleString("en-IN"), name] : [`₹${Number(v).toFixed(2)}`, name]} />
            <Legend />
            {volume && <Bar yAxisId="v" dataKey="vol" name="Volume" fill="#64748b" opacity={0.45} isAnimationActive={false} />}
            <Area yAxisId="p" isAnimationActive={false} type="monotone" dataKey="v" name={symbol} stroke="#6366f1" strokeWidth={2} fill="url(#advFill)" />
            {ma50 && <Line yAxisId="p" isAnimationActive={false} dot={false} dataKey="ma50" name="50-day avg" stroke="#0ea5e9" strokeWidth={1.5} />}
            {ma200 && <Line yAxisId="p" isAnimationActive={false} dot={false} dataKey="ma200" name="200-day avg" stroke="#ec4899" strokeWidth={1.5} />}
            {nifty && <Line yAxisId="p" isAnimationActive={false} dot={false} dataKey="nifty" name="Nifty 50 (scaled)" stroke="#8b5cf6" strokeWidth={1.5} strokeDasharray="4 3" />}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-xs text-muted">
        Prices adjusted for splits and bonus issues. A moving average is the average closing price of the last 50 or 200 trading days;
        it smooths out daily noise. &quot;vs Nifty 50&quot; scales the index to start at the same point so you can compare the paths.
      </p>
    </div>
  );
}
