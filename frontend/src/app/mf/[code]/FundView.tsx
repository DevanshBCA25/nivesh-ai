"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import GoldArea from "@/components/GoldArea";
import RiskMeter from "@/components/RiskMeter";
import WatchButton from "@/components/WatchButton";
import ReturnBars from "@/components/ReturnBars";
import { AiBox, AiPending, Card, ErrorNote, Stat, StatSkeleton } from "@/components/ui";
import { useApi, type FundAnalysis } from "@/lib/api";
import { pct, tone } from "@/lib/format";

export default function FundView() {
  const { code } = useParams<{ code: string }>();
  const { data, error } = useApi<FundAnalysis>(`/mf/${code}?explain=false`);
  const { data: withAi } = useApi<FundAnalysis>(data ? `/mf/${code}` : null);

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <StatSkeleton title="Analyzing fund" />;

  const r = data.rolling_range;
  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow">{data.meta.scheme_category ?? "Mutual fund"}</div>
        <h1 className="mt-2 font-display text-2xl text-cream sm:text-4xl">{data.meta.scheme_name ?? `Scheme ${data.scheme_code}`}</h1>
        <p className="mt-2 text-sm text-muted">
          {data.meta.fund_house} · NAV <span className="text-cream">₹{data.latest_nav.toFixed(2)}</span> as of {data.latest_date}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Stat label="1-year return" value={pct(data.returns["1y"])} valueClass={tone(data.returns["1y"])} />
        <Stat label="3-year (per year)" value={pct(data.returns["3y"])} valueClass={tone(data.returns["3y"])} />
        <Stat label="5-year (per year)" value={pct(data.returns["5y"])} valueClass={tone(data.returns["5y"])} />
        <Stat label="Volatility (3y)" value={pct(data.volatility_3y)} hint="How much the NAV swings up and down in a typical year" />
        <Stat label="Worst fall" value={pct(data.max_drawdown)} valueClass="text-rose-600" hint="Biggest drop from a peak to the lowest point after it" />
        <Stat label="Sharpe ratio" value={data.sharpe_3y?.toFixed(2) ?? "—"} hint="Return earned per unit of risk. Above 1 is generally considered good" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <RiskMeter level={data.risk.level} score={data.risk.score} />
        <Card>
          <div className="text-xs uppercase tracking-wider text-muted">Historical range</div>
          {r ? (
            <>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div><div className="text-xs text-muted">Worst</div><div className="font-display text-xl text-rose-600">{pct(r.worst)}</div></div>
                <div><div className="text-xs text-muted">Median</div><div className="font-display text-xl text-gold-light">{pct(r.median)}</div></div>
                <div><div className="text-xs text-muted">Best</div><div className="font-display text-xl text-emerald-600">{pct(r.best)}</div></div>
              </div>
              <p className="mt-4 text-sm text-muted">
                Yearly return across every {r.window_years}-year period in this fund&apos;s history ({r.samples} periods).
                Based on past data, not a promise.
              </p>
            </>
          ) : <p className="mt-3 text-sm text-muted">Not enough history to build a range yet.</p>}
        </Card>
      </div>

      <ReturnBars rows={[
        { label: "1 year", a: data.returns["1y"], b: null },
        { label: "3 years / yr", a: data.returns["3y"], b: null },
        { label: "5 years / yr", a: data.returns["5y"], b: null },
        ...(r ? [{ label: "Worst period", a: r.worst, b: null }, { label: "Best period", a: r.best, b: null }] : []),
      ]} aName="Fund" title="Returns and past range" />

      {withAi?.ai ? <AiBox text={withAi.ai.text} /> : <AiPending />}

      <div>
        <GoldArea data={data.chart} label="NAV" />
        <p className="mt-2 text-xs text-muted">
          NAV history since {data.history_start}. Expense ratio: {data.expense_ratio !== null ? pct(data.expense_ratio, 2) : "coming soon"}.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Link href={`/sip?scheme=${data.scheme_code}`} className="btn-gold px-5 py-2.5">See SIP range with this fund</Link>
        <WatchButton code={data.scheme_code} />
      </div>
    </div>
  );
}
