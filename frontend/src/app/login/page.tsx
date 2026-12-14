"use client";

import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";

export default function LoginPage() {
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!supabase) return <p className="text-muted">Sign-in is not set up yet.</p>;
  if (user) return <p className="text-muted">You are signed in as <span className="text-cream">{user.email}</span>. <Link href="/account" className="text-gold-light underline">Go to account</Link></p>;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const { error } = await supabase!.auth.signInWithOtp({ email, options: { emailRedirectTo: `${window.location.origin}/account` } });
    setBusy(false);
    if (error) setError(error.message); else setSent(true);
  }

  return (
    <div className="mx-auto max-w-md pt-6">
      <PageHeader eyebrow="Welcome" title="Sign in or create an account">
        Enter your email and we will send you a secure sign-in link. No password needed.
      </PageHeader>
      <div className="card p-6">
        {sent ? (
          <p className="text-cream/90">Link sent. Check your inbox (and spam folder) and click the link to sign in.</p>
        ) : (
          <form onSubmit={send} className="space-y-3">
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="input" />
            <button disabled={busy} className="btn-gold w-full px-4 py-3">{busy ? "Sending…" : "Send sign-in link"}</button>
            {error && <p className="text-sm text-rose-600">{error}</p>}
          </form>
        )}
      </div>
    </div>
  );
}
