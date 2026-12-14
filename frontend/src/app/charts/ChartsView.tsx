"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AdvancedChart from "@/components/AdvancedChart";
import StockSearch from "@/components/StockSearch";
import { ErrorNote, Loading, PageHeader } from "@/components/ui";
import { useApi, type StockReport } from "@/lib/api";

export default function ChartsView() {
  const s = (useSearchParams().get("s") ?? "NIFTYBEES").toUpperCase();
  const router = useRouter();
  const { data, error } = useApi<StockReport>(`/stocks/${encodeURIComponent(s)}?explain=false`);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Research & Tools" title="Advanced charts">
        Daily price history with time ranges, 50 and 200-day moving averages, trading volume and a Nifty 50 comparison.
      </PageHeader>
      <div className="max-w-md"><StockSearch onPick={(h) => router.replace(`/charts?s=${encodeURIComponent(h.symbol)}`)} placeholder="Chart another stock or ETF…" /></div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {!data && !error && <Loading text="Loading chart…" />}
      {data && data.symbol === s && (
        <>
          <div className="flex flex-wrap items-baseline gap-3">
            <h2 className="font-display text-2xl text-cream">{data.symbol}</h2>
            <span className="text-muted">{data.name}</span>
            <Link href={`/stocks/${encodeURIComponent(data.symbol)}`} className="text-sm text-gold-light hover:underline">Full report →</Link>
          </div>
          {data.daily && <AdvancedChart daily={data.daily} symbol={data.symbol} />}
        </>
      )}
    </div>
  );
}
