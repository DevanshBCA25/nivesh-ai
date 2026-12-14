"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { FundPreview } from "@/components/Previews";
import { ErrorNote, Loading, PageHeader } from "@/components/ui";

interface Hit { scheme_code: number; scheme_name: string }

const SUGGEST = ["Parag Parikh Flexi Cap", "Nifty 50 Index", "HDFC Mid Cap", "SBI Small Cap", "ICICI Prudential Liquid"];

export default function MfSearch() {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (q.trim().length < 2) return;
    const t = setTimeout(async () => {
      setLoading(true); setError(null);
      try {
        const d = await api<{ results: Hit[] }>(`/mf/search?q=${encodeURIComponent(q.trim())}`);
        setHits(d.results);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const visible = q.trim().length >= 2 ? hits : [];

  return (
    <div className="max-w-5xl">
      <PageHeader eyebrow="Mutual funds" title="Analyze any mutual fund">
        Search across every active scheme listed with AMFI. See returns, risk, worst fall and a plain-English summary.
      </PageHeader>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a fund name, e.g. Parag Parikh Flexi Cap"
        className="input text-lg" autoFocus />
      <div className="mt-3 flex flex-wrap gap-2">
        {SUGGEST.map((s) => (
          <button key={s} onClick={() => setQ(s)} className="rounded-full border border-line px-3 py-1 text-xs text-muted hover:border-gold/50 hover:text-gold-light">{s}</button>
        ))}
      </div>
      <div className="mt-4">
        {loading && <Loading text="Searching…" />}
        {error && <ErrorNote>{error}</ErrorNote>}
      </div>
      {(visible.length > 0 || (!loading && q.trim().length >= 2 && !error)) && (
        <ul className="card mt-4 divide-y divide-line">
          {visible.map((h) => (
            <li key={h.scheme_code}>
              <Link href={`/mf/${h.scheme_code}`} className="flex items-center justify-between gap-4 p-4 text-cream/90 hover:bg-indigo-50/70 hover:text-gold-light">
                <span>{h.scheme_name}</span><span className="text-muted">→</span>
              </Link>
            </li>
          ))}
          {!loading && visible.length === 0 && <li className="p-4 text-sm text-muted">No matching fund found.</li>}
        </ul>
      )}
      {q.trim().length < 2 && <div className="mt-10"><FundPreview /></div>}
    </div>
  );
}
