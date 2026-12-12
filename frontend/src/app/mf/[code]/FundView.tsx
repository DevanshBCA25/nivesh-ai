"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import RiskMeter from "@/components/RiskMeter";
import Stat from "@/components/Stat";
import WatchButton from "@/components/WatchButton";
import { api, type FundAnalysis } from "@/lib/api";
import { pct } from "@/lib/format";

export default function FundView() {
  const { code } = useParams<{ code: string }>();
  const [data, setData] = useState<FundAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<FundAnalysis>(`/mf/${code}`).then(setData).catch((e) => setError(e.message));
  }, [code]);

  if (error) return <p className="text-red-600">{error}</p>;
  if (!data) return <p>Analysis ho raha hai...</p>;

  const r = data.rolling_range;
  return (
    <div>
      <h1 className="text-2xl font-bold">{data.meta.scheme_name ?? `Scheme ${data.scheme_code}`}</h1>
      <p className="mt-1 text-sm text-slate-500">
        {data.meta.fund_house} · {data.meta.scheme_category} · NAV ₹{data.latest_nav.toFixed(2)} ({data.latest_date})
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Stat label="1 saal return" value={pct(data.returns["1y"])} />
        <Stat label="3 saal (saalana)" value={pct(data.returns["3y"])} />
        <Stat label="5 saal (saalana)" value={pct(data.returns["5y"])} />
        <Stat label="Volatility (3 saal)" value={pct(data.volatility_3y)} hint="Saal bhar mein NAV kitna upar-neeche hoti hai" />
        <Stat label="Sabse buri giravat" value={pct(data.max_drawdown)} hint="Peak se sabse neeche tak ka fall" />
        <Stat label="Sharpe ratio" value={data.sharpe_3y?.toFixed(2) ?? "N/A"} hint="Risk ke mukable return. 1 se upar achha maana jaata hai" />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <RiskMeter level={data.risk.level} score={data.risk.score} />
        <div className="rounded-lg border border-slate-200 p-4">
          <div className="text-sm text-slate-500">Pichhle data ki range</div>
          {r ? (
            <p className="mt-2 text-sm">
              Kisi bhi {r.window_years} saal mein is fund ka saalana return <strong>{pct(r.worst)}</strong> (sabse bura)
              se <strong>{pct(r.best)}</strong> (sabse achha) tak raha. Beech wala (median) <strong>{pct(r.median)}</strong>.
              <span className="block mt-1 text-xs text-slate-500">{r.samples} alag time periods se. Ye range future ka promise nahi hai.</span>
            </p>
          ) : <p className="mt-2 text-sm">Range ke liye data kaafi nahi hai.</p>}
        </div>
      </div>

      {data.ai && (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
          <div className="text-sm font-semibold text-emerald-800">Aasaan bhasha mein</div>
          <p className="mt-2 whitespace-pre-line text-sm text-slate-800">{data.ai.text}</p>
        </div>
      )}

      <div className="mt-6 h-72 rounded-lg border border-slate-200 bg-white p-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data.chart}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="d" tick={{ fontSize: 11 }} minTickGap={60} />
            <YAxis tick={{ fontSize: 11 }} domain={["auto", "auto"]} width={50} />
            <Tooltip formatter={(v) => [`₹${Number(v).toFixed(2)}`, "NAV"]} />
            <Area isAnimationActive={false} type="monotone" dataKey="v" stroke="#059669" fill="#a7f3d0" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        NAV history {data.history_start} se. Expense ratio: {data.expense_ratio !== null ? pct(data.expense_ratio, 2) : "jaldi aayega"}.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link href={`/sip?scheme=${data.scheme_code}`} className="rounded-lg bg-emerald-600 px-4 py-2 text-white">
          Is fund ke data se SIP range dekho
        </Link>
        <WatchButton code={data.scheme_code} />
      </div>
    </div>
  );
}
