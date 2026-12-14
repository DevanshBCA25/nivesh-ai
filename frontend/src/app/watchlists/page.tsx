"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChangePill, price } from "@/components/QuoteTable";
import { RiskBadge } from "@/components/RiskMeter";
import { StockPreview } from "@/components/Previews";
import StockSearch from "@/components/StockSearch";
import { ErrorNote, Loading, PageHeader } from "@/components/ui";
import { api, type Quote } from "@/lib/api";
import { inrShort, pct, tone } from "@/lib/format";
import { loadLists, newId, saveLists, type WatchList } from "@/lib/watchlists";

const SUGGEST = ["RELIANCE", "HDFCBANK", "TCS", "INFY", "ICICIBANK", "ITC", "BHARTIARTL", "SBIN"];
type SortKey = "symbol" | "change_pct" | "ret_1y" | "from_high" | "turnover";

export default function WatchlistsPage() {
  const [lists, setLists] = useState<WatchList[] | null>(null);
  const [active, setActive] = useState("main");
  const [quotes, setQuotes] = useState<Record<string, Quote>>({});
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean } | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);

  useEffect(() => { const l = loadLists(); setLists(l); setActive(l[0].id); }, []);

  const list = lists?.find((l) => l.id === active) ?? lists?.[0];
  const all = Array.from(new Set((lists ?? []).flatMap((l) => l.symbols)));
  const key = all.slice().sort().join(",");

  useEffect(() => {
    if (!key) return;
    let live = true;
    api<{ results: Quote[] }>(`/stocks/quotes?symbols=${encodeURIComponent(key)}`)
      .then((d) => { if (live) { setQuotes(Object.fromEntries(d.results.map((q) => [q.symbol, q]))); setError(null); } })
      .catch((e) => { if (live) setError(e.message); });
    return () => { live = false; };
  }, [key]);

  if (!lists || !list) return <Loading />;

  function update(next: WatchList[]) { setLists(next); saveLists(next); }
  const add = (sym: string) => !list.symbols.includes(sym) && update(lists.map((l) => l.id === list.id ? { ...l, symbols: [...l.symbols, sym] } : l));
  const remove = (sym: string) => update(lists.map((l) => l.id === list.id ? { ...l, symbols: l.symbols.filter((s) => s !== sym) } : l));
  function newList() {
    const l = { id: newId(), name: `Watchlist ${lists!.length + 1}`, symbols: [] };
    update([...lists!, l]); setActive(l.id); setRenaming(l.id);
  }
  function deleteList() {
    if (lists!.length === 1) { update([{ ...list!, symbols: [] }]); return; }
    const next = lists!.filter((l) => l.id !== list!.id);
    update(next); setActive(next[0].id);
  }

  const rows = list.symbols.map((s) => quotes[s] ?? { symbol: s, name: null, close: null, change: null, change_pct: null, turnover: null });
  if (sort) {
    rows.sort((a, b) => {
      const va = a[sort.key] ?? (sort.key === "symbol" ? "" : -Infinity);
      const vb = b[sort.key] ?? (sort.key === "symbol" ? "" : -Infinity);
      return (va < vb ? -1 : va > vb ? 1 : 0) * (sort.asc ? 1 : -1);
    });
  }
  const loaded = rows.filter((r) => r.change_pct !== null && r.change_pct !== undefined);
  const up = loaded.filter((r) => (r.change_pct ?? 0) > 0).length;
  const avg = loaded.length ? loaded.reduce((s, r) => s + (r.change_pct ?? 0), 0) / loaded.length : null;
  const th = (k: SortKey, label: string, cls = "text-right") => (
    <th className={`p-3 ${cls}`}>
      <button onClick={() => setSort({ key: k, asc: sort?.key === k ? !sort.asc : k === "symbol" })} className={`uppercase tracking-wider hover:text-gold-light ${sort?.key === k ? "text-gold-light" : ""}`}>
        {label}{sort?.key === k ? (sort.asc ? " ↑" : " ↓") : ""}
      </button>
    </th>
  );

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Watchlists" title="My watchlists">
        Keep an eye on stocks without buying them. Make as many lists as you like. Lists are saved in this browser.
      </PageHeader>

      <div className="flex flex-wrap items-center gap-2">
        {lists.map((l) => (
          renaming === l.id ? (
            <input key={l.id} autoFocus defaultValue={l.name} className="input w-44 py-2 text-sm"
              onBlur={(e) => { update(lists.map((x) => x.id === l.id ? { ...x, name: e.target.value.trim() || x.name } : x)); setRenaming(null); }}
              onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} />
          ) : (
            <button key={l.id} onClick={() => setActive(l.id)} onDoubleClick={() => setRenaming(l.id)}
              className={`rounded-lg px-4 py-2 text-sm ${l.id === list.id ? "btn-gold" : "btn-ghost"}`}>{l.name} <span className="opacity-70">({l.symbols.length})</span></button>
          )
        ))}
        <button onClick={newList} className="rounded-lg border border-dashed border-line px-4 py-2 text-sm text-muted hover:border-gold/50 hover:text-gold-light">+ New list</button>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <StockSearch placeholder={`Add a stock to "${list.name}"…`} onPick={(h) => add(h.symbol)} />
        <div className="flex gap-2">
          <button onClick={() => setRenaming(list.id)} className="btn-ghost px-4 py-2 text-sm">Rename</button>
          <button onClick={deleteList} className="rounded-xl border border-rose-400/40 px-4 py-2 text-sm text-rose-600 hover:bg-rose-400/10">{lists.length === 1 ? "Clear" : "Delete list"}</button>
        </div>
      </div>

      {list.symbols.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <div className="card p-4"><div className="text-xs uppercase tracking-wider text-muted">Stocks</div><div className="mt-1 font-display text-2xl text-cream">{list.symbols.length}</div></div>
          <div className="card p-4"><div className="text-xs uppercase tracking-wider text-muted">Up today</div><div className="mt-1 font-display text-2xl text-emerald-600">{up} <span className="text-base text-muted">/ {loaded.length}</span></div></div>
          <div className="card p-4"><div className="text-xs uppercase tracking-wider text-muted">Average move</div><div className={`mt-1 font-display text-2xl ${tone(avg)}`}>{avg === null ? "—" : `${avg > 0 ? "+" : ""}${(avg * 100).toFixed(2)}%`}</div></div>
        </div>
      )}

      {error && <ErrorNote>{error}</ErrorNote>}

      {list.symbols.length === 0 ? (
        <div className="card p-6">
          <p className="text-cream">This list is empty. Search above, or start with a popular stock:</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {SUGGEST.map((s) => <button key={s} onClick={() => add(s)} className="rounded-full border border-line px-3 py-1.5 text-sm text-muted hover:border-gold/50 hover:text-gold-light">+ {s}</button>)}
          </div>
          <div className="mt-6"><StockPreview symbols={SUGGEST.slice(0, 3)} title="Popular stocks people watch" /></div>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full whitespace-nowrap text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-muted">
              <tr className="border-b border-line">
                {th("symbol", "Symbol", "text-left")}<th className="p-3 text-right">Price</th>{th("change_pct", "Day")}
                <th className="hidden p-3 text-right md:table-cell">Day range</th>{th("from_high", "From 52W high")}{th("ret_1y", "1Y")}
                {th("turnover", "Traded value")}<th className="p-3">Risk</th><th className="p-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((q) => (
                <tr key={q.symbol} className="hover:bg-indigo-50/70">
                  <td className="p-3">
                    <Link href={`/stocks/${encodeURIComponent(q.symbol)}`} className="font-semibold text-gold-light hover:underline">{q.symbol}</Link>
                    <div className="max-w-[12rem] truncate text-xs text-muted">{q.error ? "Not found in NSE data" : q.name}</div>
                  </td>
                  <td className="p-3 text-right tabular-nums text-cream">{price(q.close)}</td>
                  <td className="p-3 text-right"><ChangePill pct={q.change_pct} /></td>
                  <td className="hidden p-3 text-right tabular-nums text-muted md:table-cell">{q.low && q.high ? `${q.low.toFixed(1)} – ${q.high.toFixed(1)}` : "—"}</td>
                  <td className="p-3 text-right tabular-nums text-cream/90">{pct(q.from_high)}</td>
                  <td className={`p-3 text-right tabular-nums ${tone(q.ret_1y)}`}>{pct(q.ret_1y)}</td>
                  <td className="p-3 text-right tabular-nums text-cream/90">{q.turnover ? inrShort(q.turnover) : "—"}</td>
                  <td className="p-3">{q.risk_level ? <RiskBadge level={q.risk_level} /> : <span className="text-muted">—</span>}</td>
                  <td className="p-3"><button onClick={() => remove(q.symbol)} aria-label={`Remove ${q.symbol}`} className="text-muted hover:text-rose-600">✕</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-muted">
        End-of-day prices from NSE, updated every evening. Double-click a list name to rename it.
        Saving mutual funds? Use the <Link href="/watchlist" className="text-gold-light underline">fund watchlist</Link> (needs sign-in).
      </p>
    </div>
  );
}
