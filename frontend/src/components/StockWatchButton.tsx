"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { loadLists, saveLists, type WatchList } from "@/lib/watchlists";

/** Add or remove a stock from one of the user's watchlists (kept in this browser). */
export default function StockWatchButton({ symbol }: { symbol: string }) {
  const [lists, setLists] = useState<WatchList[] | null>(null);
  const [open, setOpen] = useState(false);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- read localStorage once after mount
  useEffect(() => { setLists(loadLists()); }, []);
  if (!lists) return null;

  const inAny = lists.some((l) => l.symbols.includes(symbol));
  function toggle(id: string) {
    const next = lists!.map((l) => l.id !== id ? l : { ...l, symbols: l.symbols.includes(symbol) ? l.symbols.filter((s) => s !== symbol) : [...l.symbols, symbol] });
    setLists(next); saveLists(next);
  }

  return (
    <span className="relative inline-block">
      <button onClick={() => (lists.length === 1 ? toggle(lists[0].id) : setOpen(!open))} className="btn-ghost px-5 py-2.5">
        {inAny ? "★ In watchlist" : "☆ Add to watchlist"}
      </button>
      {open && (
        <div className="absolute z-20 mt-2 w-64 rounded-xl border border-line bg-raised p-2 shadow-2xl">
          {lists.map((l) => (
            <button key={l.id} onClick={() => toggle(l.id)} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-cream hover:bg-gold/10">
              {l.name}<span className="text-gold-light">{l.symbols.includes(symbol) ? "★" : "☆"}</span>
            </button>
          ))}
          <Link href="/watchlists" className="block px-3 py-2 text-xs text-muted hover:text-gold-light">Manage watchlists →</Link>
        </div>
      )}
    </span>
  );
}
