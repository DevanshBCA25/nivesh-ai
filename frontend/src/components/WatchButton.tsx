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
  if (!user) return <Link href="/login" className="btn-ghost px-4 py-2.5 text-sm">Sign in to save to watchlist</Link>;

  async function toggle() {
    if (!supabase || !user) return;
    setError(null);
    const q = watching
      ? supabase.from("watchlist").delete().eq("kind", "mf").eq("ref", String(code))
      : supabase.from("watchlist").insert({ user_id: user.id, kind: "mf", ref: String(code) });
    const { error } = await q;
    if (error) setError("Could not save. Please try again.");
    else setWatching(!watching);
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button onClick={toggle} disabled={watching === null} className="btn-ghost px-4 py-2.5 text-sm">
        {watching ? "★ In watchlist" : "☆ Add to watchlist"}
      </button>
      {error && <span className="text-sm text-rose-600">{error}</span>}
    </span>
  );
}
