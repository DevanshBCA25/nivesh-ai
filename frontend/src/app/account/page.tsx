"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";

interface SavedProfile { profile: string; score: number; created_at: string }

export default function AccountPage() {
  const { user, loading } = useAuth();
  const [history, setHistory] = useState<SavedProfile[] | null>(null);

  useEffect(() => {
    if (!supabase || !user) return;
    supabase.from("risk_profiles").select("profile, score, created_at")
      .order("created_at", { ascending: false }).limit(5)
      .then(({ data }) => setHistory(data ?? []));
  }, [user]);

  if (loading) return <p>Load ho raha hai...</p>;
  if (!user) return <p>Pehle <Link href="/login" className="text-emerald-700 underline">login</Link> karo.</p>;

  const latest = history?.[0];
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold">Aapka account</h1>
      <p className="mt-1 text-slate-600">{user.email}</p>
      <div className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="font-semibold">Risk profile</h2>
        {history === null ? <p className="mt-2 text-sm">Load ho raha hai...</p> : latest ? (
          <>
            <p className="mt-2">Latest: <strong className="text-emerald-700">{latest.profile}</strong> (score {latest.score}/100,{" "}
              {new Date(latest.created_at).toLocaleDateString("en-IN")})</p>
            {history.length > 1 && (
              <ul className="mt-2 text-sm text-slate-500">
                {history.slice(1).map((h) => (
                  <li key={h.created_at}>{new Date(h.created_at).toLocaleDateString("en-IN")}: {h.profile} ({h.score})</li>
                ))}
              </ul>
            )}
          </>
        ) : <p className="mt-2 text-sm">Abhi tak quiz nahi diya.</p>}
        <Link href="/quiz" className="mt-3 inline-block text-sm text-emerald-700 underline">
          {latest ? "Quiz dobara do" : "Quiz do"}
        </Link>
      </div>
      <Link href="/watchlist" className="mt-4 inline-block rounded-lg bg-emerald-600 px-4 py-2 text-white">Meri watchlist</Link>
    </div>
  );
}
