"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FundPreview } from "@/components/Previews";
import { RiskBadge } from "@/components/RiskMeter";
import { ErrorNote, Loading, PageHeader } from "@/components/ui";
import { api, type RiskLevel } from "@/lib/api";
import { pct, tone } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";

interface Summary {
  scheme_code: number; scheme_name: string | null; latest_nav: number | null;
  returns: { "1y": number | null; "3y": number | null }; risk: { level: RiskLevel }; error?: string;
}

export default function WatchlistPage() {
  const { user, loading } = useAuth();
  const [items, setItems] = useState<Summary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase || !user) return;
    (async () => {
      const { data, error } = await supabase.from("watchlist").select("ref").eq("kind", "mf").order("added_at", { ascending: false });
      if (error) { setError("Could not load your watchlist."); return; }
      const codes = (data ?? []).map((r) => r.ref);
      if (!codes.length) { setItems([]); return; }
      try {
        setItems((await api<{ results: Summary[] }>(`/mf/summary?codes=${codes.join(",")}`)).results);
      } catch (e) {
        setError((e as Error).message);
      }
    })();
  }, [user]);

  if (loading) return <Loading />;
  if (!user) return (
    <div className="space-y-8">
      <p className="text-muted">Please <Link href="/login" className="text-gold-light underline">sign in</Link> to use your watchlist.</p>
      <FundPreview title="Popular funds to explore" />
    </div>
  );

  return (
    <div>
      <PageHeader eyebrow="Watchlist" title="My watchlist" />
      {error && <ErrorNote>{error}</ErrorNote>}
      {items === null && !error && <Loading />}
      {items?.length === 0 && (
        <p className="text-muted">Your watchlist is empty. <Link href="/mf" className="text-gold-light underline">Find a fund</Link> and tap &quot;Add to watchlist&quot;.</p>
      )}
      {items?.length === 0 && (
        <div className="mt-8"><FundPreview title="Popular funds to explore" /></div>
      )}
      {items && items.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-muted">
              <tr className="border-b border-line"><th className="p-4">Fund</th><th className="p-4">NAV</th><th className="p-4">1Y</th><th className="p-4">3Y (per year)</th><th className="p-4">Risk</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((i) => (
                <tr key={i.scheme_code} className="hover:bg-indigo-50/70">
                  <td className="p-4"><Link href={`/mf/${i.scheme_code}`} className="text-cream hover:text-gold-light">{i.scheme_name ?? i.scheme_code}</Link></td>
                  <td className="p-4 text-cream/90">{i.latest_nav !== null ? `₹${i.latest_nav.toFixed(2)}` : "—"}</td>
                  <td className={`p-4 ${tone(i.returns["1y"])}`}>{pct(i.returns["1y"])}</td>
                  <td className={`p-4 ${tone(i.returns["3y"])}`}>{pct(i.returns["3y"])}</td>
                  <td className="p-4"><RiskBadge level={i.risk.level} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
