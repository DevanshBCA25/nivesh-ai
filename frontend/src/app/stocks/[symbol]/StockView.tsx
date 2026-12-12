"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import RiskMeter from "@/components/RiskMeter";
import Stat from "@/components/Stat";
import { api, type StockReport } from "@/lib/api";
import { inrShort, pct } from "@/lib/format";

export default function StockView() {
  const { symbol: rawSymbol } = useParams<{ symbol: string }>();
  const symbol = decodeURIComponent(rawSymbol);
  const [data, setData] = useState<StockReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<StockReport>(`/stocks/${encodeURIComponent(symbol)}`).then(setData).catch((e) => setError(e.message));
  }, [symbol]);

  if (error) return <p className="text-red-600">{error}</p>;
  if (!data) return <p>Report ban raha hai...</p>;

  const r = data.range_52w;
  return (
    <div>
      <h1 className="text-2xl font-bold">{data.symbol} <span className="text-lg font-normal text-slate-500">{data.name}</span></h1>
      <p className="mt-1 text-sm text-slate-500">Close ₹{data.last_close.toFixed(2)} ({data.last_date}) · NSE {data.series}</p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Stat label="1 saal return" value={pct(data.returns["1y"])} hint={`Nifty 50: ${pct(data.nifty_1y)}`} />
        <Stat label="3 saal (saalana)" value={pct(data.returns["3y"])} />
        <Stat label="5 saal (saalana)" value={pct(data.returns["5y"])} />
        <Stat label="Beta (1 saal)" value={data.beta_1y?.toFixed(2) ?? "N/A"} hint="Market 1% hile to ye kitna % hilta hai" />
        <Stat label="Volatility (1 saal)" value={pct(data.volatility_1y)} hint="Saal bhar mein price kitna upar-neeche hota hai" />
        <Stat label="Sabse buri giravat" value={pct(data.max_drawdown)} hint="Peak se sabse neeche tak ka fall" />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <RiskMeter level={data.risk.level} score={data.risk.score} />
        <div className="rounded-lg border border-slate-200 p-4">
          <div className="text-sm text-slate-500">52-week range</div>
          {r ? (
            <>
              <div className="mt-3 flex justify-between text-xs text-slate-500"><span>₹{r.low.toFixed(0)}</span><span>₹{r.high.toFixed(0)}</span></div>
              <div className="relative mt-1 h-2 rounded bg-slate-200">
                <div className="absolute -top-1 h-4 w-1.5 rounded bg-emerald-600" style={{ left: `calc(${r.position * 100}% - 3px)` }} />
              </div>
              <p className="mt-2 text-sm">{r.from_high > -0.005 ? "52-week high pe chal raha hai." : `52-week high se ${pct(-r.from_high)} neeche.`}</p>
            </>
          ) : <p className="mt-2 text-sm">Data kam hai.</p>}
          {data.avg_daily_turnover_90d !== null && (
            <p className="mt-2 text-xs text-slate-500">Roz ka average trading: {inrShort(data.avg_daily_turnover_90d)}</p>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
          <div className="font-semibold text-emerald-800">Achhi baatein</div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {data.positives.length ? data.positives.map((p) => <li key={p}>{p}</li>) : <li>Koi khaas baat nahi.</li>}
          </ul>
        </div>
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <div className="font-semibold text-amber-800">Dhyan dene wali baatein</div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {data.watch_points.length ? data.watch_points.map((p) => <li key={p}>{p}</li>) : <li>Koi khaas baat nahi.</li>}
          </ul>
        </div>
      </div>

      {data.ai && (
        <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-sm font-semibold text-emerald-800">Aasaan bhasha mein</div>
          <p className="mt-2 whitespace-pre-line text-sm">{data.ai.text}</p>
        </div>
      )}

      <div className="mt-6 h-72 rounded-lg border border-slate-200 bg-white p-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data.chart}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="d" tick={{ fontSize: 11 }} minTickGap={60} />
            <YAxis tick={{ fontSize: 11 }} domain={["auto", "auto"]} width={60} />
            <Tooltip formatter={(v) => [`₹${Number(v).toFixed(2)}`, "Price (adjusted)"]} />
            <Area isAnimationActive={false} type="monotone" dataKey="v" stroke="#059669" fill="#a7f3d0" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-1 text-xs text-slate-500">{data.data_note} Data {data.history_start} se.</p>

      <Link href={`/compare?symbols=${encodeURIComponent(data.symbol)}`} className="mt-6 inline-block rounded-lg bg-emerald-600 px-4 py-2 text-white">
        Dusre stock se compare karo
      </Link>
    </div>
  );
}
