"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";

export default function WatchButton({ code }: { code: number }) {
  const { user, enabled } = useAuth();
  const [watching, setWatching] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase || !user) return;
    supabase.from("watchlist").select("ref").eq("kind", "mf").eq("ref", String(code)).maybeSingle()
      .then(({ data }) => setWatching(!!data));
  }, [user, code]);

  if (!enabled) return null;
  if (!user) {
    return <Link href="/login" className="rounded-lg border border-emerald-600 px-4 py-2 text-emerald-700">Login karke watchlist mein daalo</Link>;
  }

  async function toggle() {
    if (!supabase || !user) return;
    setError(null);
    const q = watching
      ? supabase.from("watchlist").delete().eq("kind", "mf").eq("ref", String(code))
      : supabase.from("watchlist").insert({ user_id: user.id, kind: "mf", ref: String(code) });
    const { error } = await q;
    if (error) setError("Save nahi ho paya, dobara try karo.");
    else setWatching(!watching);
  }

  return (
    <span>
      <button onClick={toggle} disabled={watching === null}
        className="rounded-lg border border-emerald-600 px-4 py-2 text-emerald-700 hover:bg-emerald-50">
        {watching ? "★ Watchlist mein hai (hatao)" : "☆ Watchlist mein daalo"}
      </button>
      {error && <span className="ml-2 text-sm text-red-600">{error}</span>}
    </span>
  );
}
