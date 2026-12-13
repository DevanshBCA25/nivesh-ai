"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Loading, PageHeader } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";

interface SavedProfile { profile: string; score: number; created_at: string }

export default function AccountPage() {
  const { user, loading } = useAuth();
  const [history, setHistory] = useState<SavedProfile[] | null>(null);

  useEffect(() => {
    if (!supabase || !user) return;
    supabase.from("risk_profiles").select("profile, score, created_at").order("created_at", { ascending: false }).limit(5)
      .then(({ data }) => setHistory(data ?? []));
  }, [user]);

  if (loading) return <Loading />;
  if (!user) return <p className="text-muted">Please <Link href="/login" className="text-gold-light underline">sign in</Link> first.</p>;

  const latest = history?.[0];
  return (
    <div className="max-w-2xl">
      <PageHeader eyebrow="Account" title="Your account">{user.email}</PageHeader>
      <div className="card p-6">
        <div className="text-xs uppercase tracking-wider text-muted">Risk profile</div>
        {history === null ? <div className="mt-3"><Loading /></div> : latest ? (
          <>
            <p className="mt-3 text-cream">Latest: <span className="font-display text-2xl gold-text">{latest.profile}</span>
              <span className="ml-2 text-sm text-muted">score {latest.score}/100 · {new Date(latest.created_at).toLocaleDateString("en-IN")}</span></p>
            {history.length > 1 && (
              <ul className="mt-3 space-y-1 text-sm text-muted">
                {history.slice(1).map((h) => <li key={h.created_at}>{new Date(h.created_at).toLocaleDateString("en-IN")}: {h.profile} ({h.score})</li>)}
              </ul>
            )}
          </>
        ) : <p className="mt-3 text-sm text-muted">You have not taken the quiz yet.</p>}
        <Link href="/quiz" className="mt-4 inline-block text-sm text-gold-light underline">{latest ? "Retake the quiz" : "Take the quiz"}</Link>
      </div>
      <div className="mt-4 flex gap-3">
        <Link href="/watchlist" className="btn-gold px-5 py-2.5">My watchlist</Link>
        <Link href="/portfolio" className="btn-ghost px-5 py-2.5">My portfolio</Link>
      </div>
    </div>
  );
}
