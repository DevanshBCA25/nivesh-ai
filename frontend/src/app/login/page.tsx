"use client";

import Link from "next/link";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";

export default function LoginPage() {
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!supabase) return <p>Login abhi set up nahi hai (Supabase keys missing).</p>;
  if (user) {
    return <p>Aap login ho: {user.email}. <Link href="/account" className="text-emerald-700 underline">Account dekho</Link></p>;
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const { error } = await supabase!.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/account` },
    });
    setBusy(false);
    if (error) setError(error.message); else setSent(true);
  }

  return (
    <div className="max-w-md">
      <h1 className="text-2xl font-bold">Login / Sign up</h1>
      <p className="mt-1 text-slate-600">Email daalo, hum ek login link bhejenge. Password ki zaroorat nahi.</p>
      {sent ? (
        <p className="mt-6 rounded-lg border border-emerald-300 bg-emerald-50 p-4">
          Link bhej diya! Apna email (spam folder bhi) check karo aur link pe click karo.
        </p>
      ) : (
        <form onSubmit={send} className="mt-6 space-y-3">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="aapka@email.com" className="w-full rounded-lg border border-slate-300 bg-white p-3" />
          <button disabled={busy} className="w-full rounded-lg bg-emerald-600 px-4 py-2 text-white">
            {busy ? "Bhej rahe hain..." : "Login link bhejo"}
          </button>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </form>
      )}
    </div>
  );
}
