"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, type RiskLevel } from "@/lib/api";
import { pct } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";

interface Summary {
  scheme_code: number; scheme_name: string | null; latest_nav: number | null;
  returns: { "1y": number | null; "3y": number | null }; risk: { level: RiskLevel }; error?: string;
}

const riskColor: Record<RiskLevel, string> = {
  Low: "text-emerald-700", Medium: "text-amber-600", High: "text-red-600", Unknown: "text-slate-500",
};

export default function WatchlistPage() {
  const { user, loading } = useAuth();
  const [items, setItems] = useState<Summary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase || !user) return;
    (async () => {
      const { data, error } = await supabase.from("watchlist").select("ref").eq("kind", "mf")
        .order("added_at", { ascending: false });
      if (error) { setError("Watchlist load nahi hui."); return; }
      const codes = (data ?? []).map((r) => r.ref);
      if (!codes.length) { setItems([]); return; }
      try {
        const res = await api<{ results: Summary[] }>(`/mf/summary?codes=${codes.join(",")}`);
        setItems(res.results);
      } catch (e) {
        setError((e as Error).message);
      }
    })();
  }, [user]);

  if (loading) return <p>Load ho raha hai...</p>;
  if (!user) return <p>Watchlist ke liye <Link href="/login" className="text-emerald-700 underline">login</Link> karo.</p>;

  return (
    <div>
      <h1 className="text-2xl font-bold">Meri watchlist</h1>
      {error && <p className="mt-3 text-red-600">{error}</p>}
      {items === null && !error && <p className="mt-3">Load ho raha hai...</p>}
      {items?.length === 0 && (
        <p className="mt-3 text-slate-600">Abhi khaali hai. <Link href="/mf" className="text-emerald-700 underline">Fund dhoondo</Link> aur &quot;Watchlist mein daalo&quot; dabao.</p>
      )}
      {items && items.length > 0 && (
        <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr><th className="p-3">Fund</th><th className="p-3">NAV</th><th className="p-3">1 saal</th><th className="p-3">3 saal (saalana)</th><th className="p-3">Risk</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {items.map((i) => (
                <tr key={i.scheme_code}>
                  <td className="p-3"><Link href={`/mf/${i.scheme_code}`} className="text-emerald-700 hover:underline">{i.scheme_name ?? i.scheme_code}</Link></td>
                  <td className="p-3">{i.latest_nav !== null ? `₹${i.latest_nav.toFixed(2)}` : "N/A"}</td>
                  <td className="p-3">{pct(i.returns["1y"])}</td>
                  <td className="p-3">{pct(i.returns["3y"])}</td>
                  <td className={`p-3 font-medium ${riskColor[i.risk.level]}`}>{i.risk.level}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
