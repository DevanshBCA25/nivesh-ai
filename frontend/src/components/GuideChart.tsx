"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import GoldArea from "@/components/GoldArea";
import { emi, fd, incomeTax } from "@/lib/calc";
import { useApi, type StockReport } from "@/lib/api";
import { inrShort } from "@/lib/format";

const money = (v: unknown) => inrShort(Number(v));
const axisMoney = (v: number) => (v >= 1e7 ? `${(v / 1e7).toFixed(1)}Cr` : v >= 1e6 ? `${Math.round(v / 1e5)}L` : v >= 1e5 ? `${(v / 1e5).toFixed(1)}L` : `${Math.round(v / 1000)}k`);

function sipValue(monthly: number, ratePct: number, months: number) {
  const r = ratePct / 1200;
  return r === 0 ? monthly * months : monthly * ((Math.pow(1 + r, months) - 1) / r) * (1 + r);
}

function cardPayoff(balance: number, monthlyRate: number, pay: (b: number) => number, maxMonths = 140) {
  const out: number[] = [];
  let b = balance;
  for (let m = 0; m <= maxMonths; m++) {
    out.push(Math.max(b, 0));
    if (b <= 0) continue;
    b *= 1 + monthlyRate;
    b -= Math.min(pay(b), b);
  }
  return out;
}

function Frame({ children }: { children: React.ReactNode }) {
  return <div className="h-72"><ResponsiveContainer width="100%" height="100%">{children as React.ReactElement}</ResponsiveContainer></div>;
}

/** The chart for each learn guide. All numbers are computed from the same formulas as the calculators. */
export default function GuideChart({ slug }: { slug: string }) {
  const nifty = useApi<StockReport>(slug === "stock-market" ? "/stocks/NIFTYBEES?explain=false" : null).data;

  if (slug === "banking") {
    const data = Array.from({ length: 11 }, (_, y) => ({ y: `${y}y`, "3%": fd(100000, 3, y).value, "6.5%": fd(100000, 6.5, y).value, "7.5%": fd(100000, 7.5, y).value }));
    return <Frame><LineChart data={data}><CartesianGrid vertical={false} /><XAxis dataKey="y" tickLine={false} axisLine={false} /><YAxis tickFormatter={axisMoney} tickLine={false} axisLine={false} width={48} /><Tooltip formatter={money} /><Legend />
      <Line dataKey="3%" stroke="#94a3b8" strokeWidth={2} dot={false} /><Line dataKey="6.5%" stroke="#0ea5e9" strokeWidth={2} dot={false} /><Line dataKey="7.5%" stroke="#6366f1" strokeWidth={2.5} dot={false} /></LineChart></Frame>;
  }
  if (slug === "loans") {
    const data = emi(3000000, 8.5, 20).schedule.map((s) => ({ y: `Y${s.year}`, Interest: Math.round(s.interest), Principal: Math.round(s.principal) }));
    return <Frame><BarChart data={data}><CartesianGrid vertical={false} /><XAxis dataKey="y" tickLine={false} axisLine={false} interval={1} /><YAxis tickFormatter={axisMoney} tickLine={false} axisLine={false} width={44} /><Tooltip formatter={money} /><Legend />
      <Bar dataKey="Interest" stackId="a" fill="#f43f5e" /><Bar dataKey="Principal" stackId="a" fill="#10b981" radius={[4, 4, 0, 0]} /></BarChart></Frame>;
  }
  if (slug === "credit-cards") {
    const min = cardPayoff(50000, 0.035, (b) => Math.max(b * 0.05, 500));
    const fixed = cardPayoff(50000, 0.035, () => 5000);
    const data = min.map((v, m) => ({ m, "Minimum due only": Math.round(v), "₹5,000 a month": Math.round(fixed[m]) })).filter((d) => d.m % 4 === 0);
    return <Frame><AreaChart data={data}><CartesianGrid vertical={false} /><XAxis dataKey="m" tickFormatter={(m) => `${Math.round(m / 12)}y`} tickLine={false} axisLine={false} minTickGap={30} /><YAxis tickFormatter={axisMoney} tickLine={false} axisLine={false} width={44} /><Tooltip formatter={money} labelFormatter={(m) => `Month ${m}`} /><Legend />
      <Area dataKey="Minimum due only" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.15} strokeWidth={2} /><Area dataKey="₹5,000 a month" stroke="#10b981" fill="#10b981" fillOpacity={0.2} strokeWidth={2} /></AreaChart></Frame>;
  }
  if (slug === "insurance") {
    const data = [5, 10, 15, 20, 30].map((l) => ({ inc: `₹${l} L income`, "10× income": l * 1e6, "15× income": l * 1.5e6 }));
    return <Frame><BarChart data={data}><CartesianGrid vertical={false} /><XAxis dataKey="inc" tickLine={false} axisLine={false} /><YAxis tickFormatter={axisMoney} tickLine={false} axisLine={false} width={44} /><Tooltip formatter={money} /><Legend />
      <Bar dataKey="10× income" fill="#a5b4fc" radius={[6, 6, 0, 0]} /><Bar dataKey="15× income" fill="#6366f1" radius={[6, 6, 0, 0]} /></BarChart></Frame>;
  }
  if (slug === "taxes") {
    const data = [6, 8, 10, 12, 13, 15, 18, 20, 25, 30].map((l) => {
      const t = incomeTax({ salary: l * 1e5, otherIncome: 0, oldDeductions: 200000, salaried: true });
      return { inc: `₹${l}L`, "New regime": t.new.tax, "Old regime": t.old.tax };
    });
    return <Frame><LineChart data={data}><CartesianGrid vertical={false} /><XAxis dataKey="inc" tickLine={false} axisLine={false} /><YAxis tickFormatter={axisMoney} tickLine={false} axisLine={false} width={44} /><Tooltip formatter={money} /><Legend />
      <Line dataKey="Old regime" stroke="#f59e0b" strokeWidth={2.5} /><Line dataKey="New regime" stroke="#6366f1" strokeWidth={2.5} /></LineChart></Frame>;
  }
  if (slug === "investing") {
    const data = Array.from({ length: 31 }, (_, y) => ({ y, "0% (cash at home)": 5000 * 12 * y, "8%": sipValue(5000, 8, y * 12), "12%": sipValue(5000, 12, y * 12) }));
    return <Frame><AreaChart data={data}><CartesianGrid vertical={false} /><XAxis dataKey="y" tickFormatter={(y) => `${y}y`} tickLine={false} axisLine={false} minTickGap={24} /><YAxis tickFormatter={axisMoney} tickLine={false} axisLine={false} width={48} /><Tooltip formatter={money} labelFormatter={(y) => `After ${y} years`} /><Legend />
      <Area dataKey="12%" stroke="#6366f1" fill="#6366f1" fillOpacity={0.18} strokeWidth={2.5} /><Area dataKey="8%" stroke="#0ea5e9" fill="#0ea5e9" fillOpacity={0.12} strokeWidth={2} /><Area dataKey="0% (cash at home)" stroke="#94a3b8" fill="#94a3b8" fillOpacity={0.1} strokeWidth={2} /></AreaChart></Frame>;
  }
  if (slug === "mutual-funds") {
    const data = Array.from({ length: 21 }, (_, y) => ({ y, "Cost 0.5% a year": 1e6 * Math.pow(1.115, y), "Cost 1.5% a year": 1e6 * Math.pow(1.105, y) }));
    return <Frame><LineChart data={data}><CartesianGrid vertical={false} /><XAxis dataKey="y" tickFormatter={(y) => `${y}y`} tickLine={false} axisLine={false} minTickGap={24} /><YAxis tickFormatter={axisMoney} tickLine={false} axisLine={false} width={44} /><Tooltip formatter={money} labelFormatter={(y) => `After ${y} years`} /><Legend />
      <Line dataKey="Cost 0.5% a year" stroke="#10b981" strokeWidth={2.5} dot={false} /><Line dataKey="Cost 1.5% a year" stroke="#f43f5e" strokeWidth={2.5} dot={false} /></LineChart></Frame>;
  }
  if (slug === "stock-market") {
    if (!nifty) return <div className="skeleton h-72 rounded-xl" />;
    return <GoldArea data={nifty.chart} label="NIFTYBEES close" />;
  }
  return null;
}
