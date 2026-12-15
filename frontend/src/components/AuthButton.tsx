"use client";

import Link from "next/link";
import { T } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";

export default function AuthButton() {
  const { user, loading, enabled } = useAuth();
  if (!enabled || loading) return null;
  if (!user) {
    return <Link href="/login" className="btn-gold px-4 py-1.5 text-sm"><T>Sign in</T></Link>;
  }
  return (
    <span className="flex items-center gap-4 whitespace-nowrap">
      <Link href="/watchlist" className="hover:text-gold-light"><T>Fund watchlist</T></Link>
      <Link href="/account" className="hover:text-gold-light"><T>Account</T></Link>
      <button onClick={() => supabase?.auth.signOut()} className="hover:text-rose-600">Sign out</button>
    </span>
  );
}
