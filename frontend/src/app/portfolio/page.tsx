"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AllocationDonut from "@/components/AllocationDonut";
import GoldArea from "@/components/GoldArea";
import { EXAMPLE_FUNDS, EXAMPLE_STOCKS, type FundSummary } from "@/components/Previews";
import RiskMeter from "@/components/RiskMeter";
import StockSearch from "@/components/StockSearch";
import { ErrorNote, Loading, PageHeader, Stat } from "@/components/ui";
import { api, useApi, type PortfolioHolding, type PortfolioResult, type Quote } from "@/lib/api";
import { inr, inrShort, pct, signedPct, tone } from "@/lib/format";

const KEY = "nivesh.portfolio.v1";
interface FundHit { scheme_code: number; scheme_name: string }

function FundSearch({ onPick }: { onPick: (h: FundHit) => void }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<FundHit[]>([]);
  useEffect(() => {
    if (q.trim().length < 2) return;
    const t = setTimeout(() => {
      api<{ results: FundHit[] }>(`/mf/search?q=${encodeURIComponent(q.trim())}`).then((d) => setHits(d.results)).catch(() => setHits([]));
    }, 350);
    return () => clearTimeout(t);
  }, [q]);
  const visible = q.trim().length >= 2 ? hits : [];
  return (
    <div className="relative">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a mutual fund…" className="input" />
      {visible.length > 0 && (
        <ul className="absolute z-20 mt-2 max-h-80 w-full overflow-auto rounded-xl border border-line bg-raised shadow-2xl">
          {visible.map((h) => (
            <li key={h.scheme_code}>
              <button type="button" onClick={() => { onPick(h); setQ(""); }} className="w-full px-4 py-3 text-left text-sm text-cream/90 hover:bg-gold/10">{h.scheme_name}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function PortfolioPage() {
  const [holdings, setHoldings] = useState<PortfolioHolding[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [kind, setKind] = useState<"stock" | "mf">("stock");
  const [pick, setPick] = useState<{ ref: string; label: string } | null>(null);
  const [qty, setQty] = useState("");
  const [price, setPrice] = useState("");
  const [result, setResult] = useState<{ key: string; data: PortfolioResult | null; error: string | null } | null>(null);

  // Until the user adds something, show an example portfolio (bought one year ago) so the page is never empty.
  const demoQuotes = useApi<{ results: Quote[] }>(loaded && !holdings.length ? `/stocks/quotes?symbols=${EXAMPLE_STOCKS.join(",")}` : null).data;
  const demoFunds = useApi<{ results: FundSummary[] }>(loaded && !holdings.length ? `/mf/summary?codes=${EXAMPLE_FUNDS.slice(0, 1).join(",")}` : null).data;
  const demo: PortfolioHolding[] = [
    ...(demoQuotes?.results ?? []).filter((q) => q.close && q.ret_1y !== null && q.ret_1y !== undefined)
      .map((q, i) => ({ kind: "stock" as const, ref: q.symbol, qty: [10, 5, 8][i] ?? 5, avg_price: +(q.close! / (1 + q.ret_1y!)).toFixed(2), label: q.symbol })),
    ...(demoFunds?.results ?? []).filter((f) => f.latest_nav && f.returns["1y"] !== null)
      .map((f) => ({ kind: "mf" as const, ref: String(f.scheme_code), qty: 200, avg_price: +(f.latest_nav! / (1 + f.returns["1y"]!)).toFixed(2), label: f.scheme_name ?? "" })),
  ];
  const isDemo = loaded && !holdings.length;
  const active = isDemo ? demo : holdings;
  const holdingsKey = JSON.stringify(active.map(({ kind, ref, qty, avg_price }) => [kind, ref, qty, avg_price]));

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read from localStorage on mount
      if (raw) setHoldings(JSON.parse(raw));
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(KEY, JSON.stringify(holdings));
    if (!active.length) return;
    let live = true;
    api<PortfolioResult>("/portfolio/value", {
      method: "POST",
      body: JSON.stringify({ holdings: active.map(({ kind, ref, qty, avg_price }) => ({ kind, ref, qty, avg_price })) }),
    })
      .then((d) => { if (live) setResult({ key: holdingsKey, data: d, error: null }); })
      .catch((e) => { if (live) setResult((r) => ({ key: holdingsKey, data: r?.data ?? null, error: e.message })); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- holdingsKey captures every change to the active list
  }, [loaded, holdingsKey]);

  const fresh = result?.key === holdingsKey;
  const res = active.length && fresh ? result?.data ?? null : null;
  const error = active.length && fresh ? result?.error ?? null : null;
  const busy = active.length > 0 && !fresh;

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!pick || !(Number(qty) > 0) || !(Number(price) > 0)) return;
    const h: PortfolioHolding = { kind, ref: pick.ref, qty: Number(qty), avg_price: Number(price), label: pick.label };
    setHoldings([...holdings.filter((x) => !(x.kind === h.kind && x.ref === h.ref)), h]);
    setPick(null); setQty(""); setPrice("");
  }
  const remove = (i: number) => setHoldings(holdings.filter((_, j) => j !== i));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Portfolio" title="Portfolio tracker">
        Add the stocks and mutual funds you hold to see their value, profit or loss and combined risk.
        Your holdings stay on this device only.
      </PageHeader>

      <form onSubmit={add} className="card space-y-4 p-5 sm:p-6">
        <div className="flex gap-2">
          {(["stock", "mf"] as const).map((k) => (
            <button type="button" key={k} onClick={() => { setKind(k); setPick(null); }}
              className={`rounded-lg px-4 py-2 text-sm ${kind === k ? "btn-gold" : "btn-ghost"}`}>{k === "stock" ? "Stock" : "Mutual fund"}</button>
          ))}
        </div>
        {pick ? (
          <div className="flex items-center justify-between rounded-xl border border-gold/40 bg-gold/5 px-4 py-3">
            <span className="text-sm text-cream">{pick.label}</span>
            <button type="button" onClick={() => setPick(null)} className="text-sm text-muted hover:text-rose-600">Change</button>
          </div>
        ) : kind === "stock" ? (
          <StockSearch onPick={(h) => setPick({ ref: h.symbol, label: `${h.symbol}${h.name ? ` · ${h.name}` : ""}` })} />
        ) : (
          <FundSearch onPick={(h) => setPick({ ref: String(h.scheme_code), label: h.scheme_name })} />
        )}
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input type="number" step="any" min="0" value={qty} onChange={(e) => setQty(e.target.value)} placeholder={kind === "stock" ? "Number of shares" : "Number of units"} className="input" />
          <input type="number" step="any" min="0" value={price} onChange={(e) => setPrice(e.target.value)} placeholder={kind === "stock" ? "Average buy price (₹)" : "Average buy NAV (₹)"} className="input" />
          <button disabled={!pick || !qty || !price} className="btn-gold px-6 py-3">Add holding</button>
        </div>
      </form>

      {isDemo && (
        <p className="rounded-xl border border-gold/40 bg-gold/10 px-4 py-3 text-sm text-cream">
          <span className="font-semibold">Example portfolio.</span> These holdings show how the tracker works, priced as if bought one year ago.
          Add your first stock or fund above and the example disappears.
        </p>
      )}
      {error && <ErrorNote>{error}</ErrorNote>}
      {busy && <Loading text="Valuing your portfolio… (first load can take up to a minute)" />}

      {res && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Current value" value={inrShort(res.totals.value)} />
            <Stat label="Invested" value={inrShort(res.totals.invested)} />
            <Stat label="Profit / loss" value={inrShort(res.totals.pnl)} valueClass={tone(res.totals.pnl)} hint={signedPct(res.totals.pnl_pct)} />
            <Stat label="Mix" value={Object.entries(res.allocation).map(([k, v]) => `${k === "mf" ? "Funds" : "Stocks"} ${Math.round(v * 100)}%`).join(" · ") || "—"} valueClass="text-cream text-base sm:text-lg" />
          </div>

          <div className="card overflow-x-auto">
            <table className="w-full whitespace-nowrap text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-muted">
                <tr className="border-b border-line"><th className="p-3">Holding</th><th className="p-3">Qty</th><th className="p-3">Avg</th><th className="p-3">Price</th><th className="p-3">Value</th><th className="p-3">P&amp;L</th><th className="p-3">1Y</th><th className="p-3">Weight</th><th className="p-3"></th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {res.holdings.map((r) => {
                  const idx = holdings.findIndex((h) => h.kind === r.kind && h.ref === r.ref);
                  const href = r.kind === "stock" ? `/stocks/${encodeURIComponent(r.ref)}` : `/mf/${r.ref}`;
                  return (
                    <tr key={`${r.kind}-${r.ref}`} className="hover:bg-indigo-50/70">
                      <td className="max-w-[16rem] truncate p-3"><Link href={href} className="text-cream hover:text-gold-light">{r.name}</Link>
                        <div className="text-xs text-muted">{r.kind === "mf" ? "Mutual fund" : "Stock"}</div></td>
                      {r.error ? <td colSpan={7} className="p-3 text-rose-600">{r.error}</td> : (
                        <>
                          <td className="p-3 text-cream/90">{r.qty}</td>
                          <td className="p-3 text-cream/90">₹{r.avg_price?.toFixed(2)}</td>
                          <td className="p-3 text-cream/90">₹{r.price?.toFixed(2)}</td>
                          <td className="p-3 text-cream">{inr(r.value ?? 0)}</td>
                          <td className={`p-3 ${tone(r.pnl)}`}>{inr(r.pnl ?? 0)} <span className="text-xs">({signedPct(r.pnl_pct)})</span></td>
                          <td className={`p-3 ${tone(r.ret_1y)}`}>{pct(r.ret_1y)}</td>
                          <td className="p-3 text-cream/90">{pct(r.weight, 0)}</td>
                        </>
                      )}
                      <td className="p-3">{!isDemo && <button onClick={() => idx >= 0 && remove(idx)} aria-label={`Remove ${r.name}`} className="text-muted hover:text-rose-600">✕</button>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <AllocationDonut items={res.holdings.filter((h) => h.weight).map((h) => ({ name: h.kind === "stock" ? h.ref : h.name, value: h.weight ?? 0 }))} />

          <div className="grid gap-4 md:grid-cols-2">
            <RiskMeter level={res.risk.level} score={res.risk.score} note="whole portfolio" />
            <div className="grid grid-cols-3 gap-3">
              <Stat label="Volatility" value={pct(res.risk.volatility_1y)} hint="Yearly swing of the mix" />
              <Stat label="Worst fall" value={pct(res.risk.max_drawdown_1y)} valueClass="text-rose-600" hint="Last 1 year" />
              <Stat label="Beta" value={res.risk.beta_1y?.toFixed(2) ?? "—"} hint="Move vs Nifty 50" />
            </div>
          </div>

          {res.chart.length > 1 && (
            <div>
              <GoldArea data={res.chart} label="Portfolio (start = 100)" prefix="" />
              <p className="mt-2 text-xs text-muted">{res.chart_note} Based on past data, not a promise.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
