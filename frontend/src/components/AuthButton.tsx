"use client";

import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";

export default function AuthButton() {
  const { user, loading, enabled } = useAuth();
  if (!enabled || loading) return null;
  if (!user) {
    return <Link href="/login" className="btn-gold px-4 py-1.5 text-sm">Sign in</Link>;
  }
  return (
    <span className="flex items-center gap-4 whitespace-nowrap">
      <Link href="/watchlist" className="hover:text-gold-light">Fund watchlist</Link>
      <Link href="/account" className="hover:text-gold-light">Account</Link>
      <button onClick={() => supabase?.auth.signOut()} className="hover:text-rose-300">Sign out</button>
    </span>
  );
}
