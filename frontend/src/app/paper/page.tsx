"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AllocationDonut from "@/components/AllocationDonut";
import GoldArea from "@/components/GoldArea";
import { ChangePill, price as fmtPrice } from "@/components/QuoteTable";
import StockSearch from "@/components/StockSearch";
import { Card, ErrorNote, PageHeader, Stat } from "@/components/ui";
import { useApi, type Quote } from "@/lib/api";
import { inr, inrShort, signedPct, tone } from "@/lib/format";
import { FEE_PER_ORDER, fresh, recordDay, START_CASH, summary, trade, type PaperState } from "@/lib/paper";

const KEY = "nivesh.paper.v1";
const QUICK = ["RELIANCE", "TCS", "HDFCBANK", "INFY", "NIFTYBEES"];

export default function PaperPage() {
  const [s, setS] = useState<PaperState | null>(null);
  const [sym, setSym] = useState<string>("RELIANCE");
  const [side, setSide] = useState<"BUY" | "SELL">("BUY");
  const [qty, setQty] = useState("10");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let st: PaperState;
    try { st = JSON.parse(localStorage.getItem(KEY) ?? "") as PaperState; if (!st?.positions) throw 0; } catch { st = fresh(); }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read from localStorage on mount
    setS(st);
  }, []);

  const held = s ? Object.keys(s.positions) : [];
  const symbols = Array.from(new Set([...held, sym])).sort();
  const { data, error } = useApi<{ results: Quote[] }>(s ? `/stocks/quotes?symbols=${encodeURIComponent(symbols.join(","))}` : null);
  const quotes: Record<string, Quote> = Object.fromEntries((data?.results ?? []).map((q) => [q.symbol, q]));
  const prices = Object.fromEntries(Object.entries(quotes).map(([k, q]) => [k, q.close]));
  const sum = s ? summary(s, prices) : null;
  const q = quotes[sym];

  // Save one "account value" point per day so the chart grows as the user comes back.
  const day = Object.values(quotes)[0]?.date ?? null;
  useEffect(() => {
    if (!s || !sum || !day || !data || held.some((h) => !quotes[h])) return;
    const last = s.history[s.history.length - 1];
    if (last?.d === day && last.v === Math.round(sum.total)) return;
    const next = recordDay(s, sum.total, day);
    localStorage.setItem(KEY, JSON.stringify(next));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- store today's value once prices arrive
    setS(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sum, held and quotes are derived from s and data
  }, [s, data, day]);

  function save(next: PaperState) { setS(next); localStorage.setItem(KEY, JSON.stringify(next)); }

  function place(e: React.FormEvent) {
    e.preventDefault();
    if (!s || !q?.close) return;
    const r = trade(s, sym, side, Number(qty), q.close);
    if (typeof r === "string") { setMsg({ ok: false, text: r }); return; }
    save(r);
    setMsg({ ok: true, text: `${side === "BUY" ? "Bought" : "Sold"} ${qty} ${sym} at ${fmtPrice(q.close)} (virtual).` });
  }

  function reset() {
    if (!confirm("Start again with ₹10 lakh of virtual cash? Your practice trades will be cleared.")) return;
    save(fresh()); setMsg(null);
  }

  if (!s || !sum) return <PageHeader eyebrow="Research & Tools" title="Paper trading" />;
  const est = (q?.close ?? 0) * (Number(qty) || 0);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Research & Tools" title="Paper trading">
        Practise buying and selling NSE stocks with ₹10 lakh of virtual money. No real money, no real orders.
        Trades use the latest NSE closing price and a flat ₹{FEE_PER_ORDER} charge per order.
      </PageHeader>

      <div className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Account value" value={inrShort(sum.total)} hint={`Started with ${inrShort(START_CASH)}`} />
        <Stat label="Total gain / loss" value={inrShort(sum.change)} valueClass={tone(sum.change)} hint={signedPct(sum.changePct, 2)} />
        <Stat label="Cash left" value={inrShort(sum.cash)} />
        <Stat label="In stocks" value={inrShort(sum.value)} hint={`Unrealised ${inr(sum.unrealised)} · Booked ${inr(sum.realised)}`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <form onSubmit={place} className="card order-2 space-y-4 p-5 sm:p-6 lg:order-1">
          <div className="eyebrow">Place a practice order</div>
          <StockSearch onPick={(h) => { setSym(h.symbol); setMsg(null); }} placeholder="Search any NSE stock…" />
          <div className="flex flex-wrap gap-2">
            {QUICK.map((x) => <button type="button" key={x} onClick={() => { setSym(x); setMsg(null); }} className={`rounded-full border px-3 py-1 text-xs ${x === sym ? "border-gold bg-indigo-50 text-gold-light" : "border-line text-muted hover:border-gold/50"}`}>{x}</button>)}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-900/[0.03] p-4">
            <div>
              <Link href={`/stocks/${encodeURIComponent(sym)}`} className="font-semibold text-gold-light hover:underline">{sym}</Link>
              <div className="text-xs text-muted">{q?.name ?? (error ? "Price not available" : "Loading price…")}</div>
            </div>
            <div className="text-right"><div className="font-display text-2xl text-cream">{fmtPrice(q?.close)}</div><ChangePill pct={q?.change_pct} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-[auto_1fr_auto]">
            <div className="flex overflow-hidden rounded-xl border border-line">
              {(["BUY", "SELL"] as const).map((x) => <button type="button" key={x} onClick={() => setSide(x)} className={`px-5 py-3 text-sm font-semibold ${side === x ? (x === "BUY" ? "bg-emerald-500 text-white" : "bg-rose-500 text-white") : "bg-white text-muted"}`}>{x === "BUY" ? "Buy" : "Sell"}</button>)}
            </div>
            <input type="number" min="1" step="1" value={qty} onChange={(e) => setQty(e.target.value)} className="input" aria-label="Quantity" placeholder="Quantity" />
            <button disabled={!q?.close} className="btn-gold px-6 py-3">Place order</button>
          </div>
          <p className="text-xs text-muted">Estimated {side === "BUY" ? "cost" : "proceeds"}: {inr(est)} + ₹{FEE_PER_ORDER} charge{s.positions[sym] ? ` · You hold ${s.positions[sym].qty}` : ""}</p>
          {msg && (msg.ok ? <p className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800" data-testid="paper-ok">{msg.text}</p> : <ErrorNote>{msg.text}</ErrorNote>)}
        </form>
        <div className="order-1 lg:order-2">
          <AllocationDonut stacked title="Account mix" center={inrShort(sum.total)}
            items={[{ name: "Cash", value: sum.cash }, ...held.map((h) => ({ name: h, value: s.positions[h].qty * (prices[h] ?? s.positions[h].avg) }))]} />
        </div>
      </div>

      <Card className="overflow-x-auto p-0">
        <div className="p-5 pb-2 text-xs uppercase tracking-wider text-muted">Practice holdings</div>
        {held.length === 0 ? <p className="p-5 pt-1 text-sm text-muted">No holdings yet. Place your first practice order above.</p> : (
          <table className="w-full whitespace-nowrap text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-muted"><tr className="border-b border-line"><th className="p-3">Stock</th><th className="p-3 text-right">Qty</th><th className="p-3 text-right">Avg</th><th className="p-3 text-right">Last</th><th className="p-3 text-right">Value</th><th className="p-3 text-right">Gain / loss</th><th className="p-3" /></tr></thead>
            <tbody className="divide-y divide-line">
              {held.map((h) => {
                const p = s.positions[h]; const last = prices[h] ?? p.avg; const pl = (last - p.avg) * p.qty;
                return (
                  <tr key={h} className="hover:bg-indigo-50/70">
                    <td className="p-3"><button type="button" onClick={() => { setSym(h); setSide("SELL"); setQty(String(p.qty)); }} className="font-semibold text-gold-light hover:underline">{h}</button></td>
                    <td className="p-3 text-right">{p.qty}</td><td className="p-3 text-right">{fmtPrice(p.avg)}</td><td className="p-3 text-right">{fmtPrice(last)}</td>
                    <td className="p-3 text-right">{inr(last * p.qty)}</td>
                    <td className={`p-3 text-right ${tone(pl)}`}>{inr(pl)} <span className="text-xs">({signedPct(last / p.avg - 1)})</span></td>
                    <td className="p-3 text-right"><button type="button" onClick={() => { setSym(h); setSide("SELL"); setQty(String(p.qty)); }} className="text-xs text-rose-600 hover:underline">Sell</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>

      {s.history.length > 1 ? (
        <div><GoldArea data={s.history} label="Account value" /><p className="mt-2 text-xs text-muted">One point per trading day you visit. Virtual results; real trading also has taxes and other charges.</p></div>
      ) : <p className="text-sm text-muted">Your account-value chart appears here after you visit on a second trading day.</p>}

      {s.trades.length > 0 && (
        <Card>
          <div className="text-xs uppercase tracking-wider text-muted">Order history</div>
          <ul className="mt-3 divide-y divide-line text-sm">
            {s.trades.slice(0, 30).map((t, i) => (
              <li key={`${t.at}-${i}`} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span><span className={`mr-2 rounded px-1.5 py-0.5 text-xs font-semibold ${t.side === "BUY" ? "bg-emerald-500/15 text-emerald-700" : "bg-rose-500/15 text-rose-700"}`}>{t.side}</span>{t.qty} {t.symbol} at {fmtPrice(t.price)}</span>
                <span className="text-xs text-muted">{t.pnl !== undefined && <span className={`mr-3 ${tone(t.pnl)}`}>{inr(t.pnl)}</span>}{new Date(t.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">Practice only. Results here say nothing about future real returns. Saved in this browser.</p>
        <button type="button" onClick={reset} className="btn-ghost px-4 py-2 text-sm">Start over</button>
      </div>
    </div>
  );
}
