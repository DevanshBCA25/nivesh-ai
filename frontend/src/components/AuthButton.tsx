"use client";

import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";

export default function AuthButton() {
  const { user, loading, enabled } = useAuth();
  if (!enabled || loading) return null;
  if (!user) {
    return <Link href="/login" className="rounded-md bg-emerald-600 px-3 py-1 text-white hover:bg-emerald-700">Login</Link>;
  }
  return (
    <span className="flex items-center gap-3 whitespace-nowrap">
      <Link href="/watchlist" className="hover:text-emerald-700">Watchlist</Link>
      <Link href="/account" className="hover:text-emerald-700">Account</Link>
      <button onClick={() => supabase?.auth.signOut()} className="text-slate-500 hover:text-red-600">Logout</button>
    </span>
  );
}
