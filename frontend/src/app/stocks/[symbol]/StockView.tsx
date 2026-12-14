"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import AdvancedChart from "@/components/AdvancedChart";
import GoldArea from "@/components/GoldArea";
import NewsList from "@/components/NewsList";
import RiskMeter from "@/components/RiskMeter";
import StockWatchButton from "@/components/StockWatchButton";
import ReturnBars from "@/components/ReturnBars";
import { AiBox, AiPending, Card, ErrorNote, Stat, StatSkeleton } from "@/components/ui";
import { useApi, type StockReport } from "@/lib/api";
import { inrShort, pct, tone } from "@/lib/format";

export default function StockView() {
  const { symbol: rawSymbol } = useParams<{ symbol: string }>();
  const symbol = decodeURIComponent(rawSymbol);
  // Numbers first (fast), the AI explanation separately so it never holds the page back.
  const { data, error } = useApi<StockReport>(`/stocks/${encodeURIComponent(symbol)}?explain=false`);
  const { data: withAi } = useApi<StockReport>(data ? `/stocks/${encodeURIComponent(symbol)}` : null);

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <StatSkeleton title={symbol} />;

  const r = data.range_52w;
  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow">NSE · {data.series}</div>
        <h1 className="mt-2 font-display text-3xl text-cream sm:text-4xl">{data.symbol}</h1>
        <p className="mt-1 text-muted">{data.name}</p>
        <p className="mt-2 text-sm text-muted">Close <span className="text-cream">₹{data.last_close.toFixed(2)}</span> on {data.last_date}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Stat label="1-year return" value={pct(data.returns["1y"])} valueClass={tone(data.returns["1y"])} hint={`Nifty 50 in the same year: ${pct(data.nifty_1y)}`} />
        <Stat label="3-year (per year)" value={pct(data.returns["3y"])} valueClass={tone(data.returns["3y"])} />
        <Stat label="5-year (per year)" value={pct(data.returns["5y"])} valueClass={tone(data.returns["5y"])} />
        <Stat label="Beta (1y)" value={data.beta_1y?.toFixed(2) ?? "—"} hint="If the market moves 1%, this stock has moved about this many %" />
        <Stat label="Volatility (1y)" value={pct(data.volatility_1y)} hint="How much the price swings up and down in a typical year" />
        <Stat label="Worst fall" value={pct(data.max_drawdown)} valueClass="text-rose-600" hint="Biggest drop from a peak to the lowest point after it" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <RiskMeter level={data.risk.level} score={data.risk.score} />
        <Card>
          <div className="text-xs uppercase tracking-wider text-muted">52-week range</div>
          {r ? (
            <>
              <div className="mt-5 flex justify-between text-xs text-muted"><span>₹{r.low.toFixed(0)}</span><span>₹{r.high.toFixed(0)}</span></div>
              <div className="relative mt-1.5 h-2 rounded-full bg-slate-900/10">
                <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-gold-dark to-gold-light" style={{ width: `${r.position * 100}%` }} />
                <div className="absolute -top-1.5 h-5 w-5 rounded-full border-2 border-white bg-cream" style={{ left: `calc(${r.position * 100}% - 10px)` }} />
              </div>
              <p className="mt-4 text-sm text-muted">{r.from_high > -0.005 ? "Trading at its 52-week high." : `${pct(-r.from_high)} below its 52-week high.`}</p>
            </>
          ) : <p className="mt-3 text-sm text-muted">Not enough data yet.</p>}
          {data.avg_daily_turnover_90d !== null && <p className="mt-2 text-xs text-muted">Average daily traded value (90 days): {inrShort(data.avg_daily_turnover_90d)}</p>}
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <div className="text-xs uppercase tracking-wider text-emerald-600">Strengths in the data</div>
          <ul className="mt-3 space-y-2 text-sm text-cream/90">
            {(data.positives.length ? data.positives : ["Nothing stands out."]).map((p) => <li key={p} className="flex gap-2"><span className="text-emerald-600">+</span>{p}</li>)}
          </ul>
        </Card>
        <Card>
          <div className="text-xs uppercase tracking-wider text-amber-700">Points to watch</div>
          <ul className="mt-3 space-y-2 text-sm text-cream/90">
            {(data.watch_points.length ? data.watch_points : ["Nothing stands out."]).map((p) => <li key={p} className="flex gap-2"><span className="text-amber-700">!</span>{p}</li>)}
          </ul>
        </Card>
      </div>

      <ReturnBars rows={[
        { label: "1 year", a: data.returns["1y"], b: data.nifty_1y },
        { label: "3 years / yr", a: data.returns["3y"], b: null },
        { label: "5 years / yr", a: data.returns["5y"], b: null },
      ]} aName={data.symbol} bName="Nifty 50" title="Returns at a glance" />

      {withAi?.ai ? <AiBox text={withAi.ai.text} /> : <AiPending />}

      <div>
        {data.daily && data.daily.length > 1 ? <AdvancedChart daily={data.daily} symbol={data.symbol} /> : <GoldArea data={data.chart} label="Price (adjusted)" />}
        <p className="mt-2 text-xs text-muted">{data.data_note} Data since {data.history_start}.</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href={`/compare?symbols=${encodeURIComponent(data.symbol)}`} className="btn-gold inline-block px-5 py-2.5">Compare with another stock</Link>
        <StockWatchButton symbol={data.symbol} />
      </div>

      <section className="pt-4">
        <div className="eyebrow">In the news</div>
        <h2 className="mt-2 mb-4 font-display text-2xl text-cream">{data.symbol} headlines</h2>
        <NewsList symbol={data.symbol} limit={8} />
      </section>
    </div>
  );
}
