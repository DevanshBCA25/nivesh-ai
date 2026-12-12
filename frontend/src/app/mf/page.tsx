"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Hit { scheme_code: number; scheme_name: string }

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
    <div>
      <h1 className="text-2xl font-bold">Mutual fund dhoondo</h1>
      <p className="mt-1 text-slate-600">Fund ka naam likho, jaise &quot;parag parikh flexi&quot; ya &quot;nifty 50 index&quot;.</p>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Fund ka naam..."
        className="mt-4 w-full rounded-lg border border-slate-300 bg-white p-3 outline-none focus:border-emerald-500" />
      {loading && <p className="mt-3 text-sm text-slate-500">Dhoondh rahe hain...</p>}
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <ul className="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
        {visible.map((h) => (
          <li key={h.scheme_code}>
            <Link href={`/mf/${h.scheme_code}`} className="block p-3 hover:bg-emerald-50">{h.scheme_name}</Link>
          </li>
        ))}
        {!loading && q.trim().length >= 2 && visible.length === 0 && !error && (
          <li className="p-3 text-sm text-slate-500">Koi fund nahi mila.</li>
        )}
      </ul>
    </div>
  );
}
