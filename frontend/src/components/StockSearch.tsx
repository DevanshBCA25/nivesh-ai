"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export interface StockHit { symbol: string; name: string | null }

export default function StockSearch({ onPick, placeholder }: { onPick: (h: StockHit) => void; placeholder?: string }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<StockHit[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (q.trim().length < 1) return;
    const t = setTimeout(async () => {
      try {
        setError(null);
        setHits((await api<{ results: StockHit[] }>(`/stocks/search?q=${encodeURIComponent(q.trim())}`)).results);
      } catch (e) {
        setError((e as Error).message);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const visible = q.trim() ? hits : [];
  return (
    <div className="relative">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder ?? "Search by NSE symbol or company name…"} className="input" />
      {error && <p className="mt-2 text-sm text-rose-300">{error}</p>}
      {visible.length > 0 && (
        <ul className="absolute z-20 mt-2 max-h-80 w-full overflow-auto rounded-xl border border-line bg-raised shadow-2xl">
          {visible.map((h) => (
            <li key={h.symbol}>
              <button type="button" onClick={() => { onPick(h); setQ(""); }}
                className="flex w-full items-baseline gap-3 px-4 py-3 text-left hover:bg-gold/10">
                <span className="font-semibold text-gold-light">{h.symbol}</span>
                <span className="truncate text-sm text-muted">{h.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
