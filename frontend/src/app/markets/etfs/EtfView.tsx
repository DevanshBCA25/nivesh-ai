"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ChangePill, price } from "@/components/QuoteTable";
import { Card, ErrorNote, Loading, PageHeader } from "@/components/ui";
import { api, type EtfRow } from "@/lib/api";
import { inrShort, pct, tone } from "@/lib/format";

const KINDS = ["All", "Equity index", "Gold", "Silver", "Bonds", "Liquid / money market", "International"];

export default function EtfView() {
  const kind = useSearchParams().get("kind") ?? "All";
  const router = useRouter();
  const [rows, setRows] = useState<EtfRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    api<{ etfs: EtfRow[] }>("/markets/etfs").then((d) => setRows(d.etfs)).catch((e) => setError(e.message));
  }, []);

  const metals = kind === "Gold" || kind === "Silver";
  const shown = (rows ?? []).filter((r) => (kind === "All" || r.kind === kind) &&
    `${r.symbol} ${r.name}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Markets" title={metals ? "Gold & silver" : "Exchange-traded funds (ETFs)"}>
        {metals
          ? "Gold and silver ETFs on NSE follow the price of the metal, so they are an easy way to track commodity prices in rupees."
          : "ETFs are funds that trade on NSE like shares. Each one follows an index, a metal or a bond basket."}
      </PageHeader>

      <div className="flex flex-wrap gap-2">
        {KINDS.map((k) => (
          <button key={k} onClick={() => router.replace(k === "All" ? "/markets/etfs" : `/markets/etfs?kind=${encodeURIComponent(k)}`)}
            className={`rounded-lg px-3.5 py-1.5 text-sm ${kind === k ? "btn-gold" : "btn-ghost"}`}>{k}</button>
        ))}
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ETFs, e.g. nifty, gold, bank…" className="input max-w-md" />

      {error && <ErrorNote>{error}</ErrorNote>}
      {!rows && !error && <Loading text="Loading ETFs…" />}
      {rows && (
        <div className="card overflow-x-auto">
          <table className="w-full whitespace-nowrap text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-muted">
              <tr className="border-b border-line"><th className="p-3">ETF</th><th className="p-3">Type</th><th className="p-3 text-right">Price</th>
                <th className="p-3 text-right">Day</th><th className="p-3 text-right">1Y</th><th className="p-3 text-right">Volatility</th><th className="p-3 text-right">Traded value</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((r) => (
                <tr key={r.symbol} className="hover:bg-white/[0.03]">
                  <td className="p-3"><Link href={`/stocks/${encodeURIComponent(r.symbol)}`} className="font-semibold text-gold-light hover:underline">{r.symbol}</Link>
                    <div className="max-w-[16rem] truncate text-xs text-muted">{r.name}</div></td>
                  <td className="p-3 text-muted">{r.kind}</td>
                  <td className="p-3 text-right tabular-nums text-cream">{price(r.close)}</td>
                  <td className="p-3 text-right"><ChangePill pct={r.change_pct} /></td>
                  <td className={`p-3 text-right tabular-nums ${tone(r.ret_1y)}`}>{pct(r.ret_1y)}</td>
                  <td className="p-3 text-right tabular-nums text-cream/90">{pct(r.volatility_1y)}</td>
                  <td className="p-3 text-right tabular-nums text-cream/90">{r.turnover ? inrShort(r.turnover) : "—"}</td>
                </tr>
              ))}
              {!shown.length && <tr><td colSpan={7} className="p-4 text-muted">No ETFs match.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      <Card>
        <div className="text-xs uppercase tracking-wider text-muted">Good to know</div>
        <p className="mt-2 text-sm text-cream/90">
          Two ETFs that follow the same thing can still differ in cost (expense ratio) and in how closely they track it.
          A higher traded value usually means it is easier to buy or sell close to the fair price. Prices are end-of-day from NSE.
        </p>
      </Card>
    </div>
  );
}
