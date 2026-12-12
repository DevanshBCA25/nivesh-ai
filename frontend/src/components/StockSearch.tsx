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
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder ?? "Symbol ya company ka naam..."}
        className="w-full rounded-lg border border-slate-300 bg-white p-3 outline-none focus:border-emerald-500" />
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {visible.length > 0 && (
        <ul className="absolute z-10 mt-1 max-h-72 w-full overflow-auto rounded-lg border border-slate-200 bg-white shadow">
          {visible.map((h) => (
            <li key={h.symbol}>
              <button type="button" onClick={() => { onPick(h); setQ(""); }}
                className="block w-full p-3 text-left hover:bg-emerald-50">
                <span className="font-semibold">{h.symbol}</span>
                <span className="ml-2 text-sm text-slate-500">{h.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
