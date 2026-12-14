"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";
import { ErrorNote, Loading, PageHeader } from "@/components/ui";

interface Question { id: string; text: string; options: { label: string; score: number }[] }
interface Result {
  score: number; profile: string; summary: string; suits_risk_levels: string[];
  example_mix: Record<string, number>; notes: string[]; disclaimer: string;
}

export default function QuizPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<"yes" | "no" | null>(null);
  const [attempt, setAttempt] = useState(0);
  const { user, enabled } = useAuth();

  useEffect(() => {
    api<{ questions: Question[] }>("/quiz/questions")
      .then((d) => { setQuestions(d.questions); setError(null); })
      .catch(() => setError("Could not load the quiz. The server may be waking up (free hosting sleeps when idle). Please retry in 30 seconds."));
  }, [attempt]);

  async function choose(idx: number) {
    const q = questions[step];
    const next = { ...answers, [q.id]: idx };
    setAnswers(next);
    if (step + 1 < questions.length) { setStep(step + 1); return; }
    setBusy(true);
    try {
      const r = await api<Result>("/quiz/score", { method: "POST", body: JSON.stringify({ answers: next }) });
      setResult(r);
      localStorage.setItem("riskProfile", JSON.stringify({ profile: r.profile, score: r.score }));
      if (supabase && user) {
        const { error: dbErr } = await supabase.from("risk_profiles").insert({ user_id: user.id, answers: next, score: r.score, profile: r.profile });
        setSaved(dbErr ? "no" : "yes");
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function restart() { setAnswers({}); setStep(0); setResult(null); setSaved(null); }

  if (error) return (
    <div className="max-w-xl space-y-4">
      <ErrorNote>{error}</ErrorNote>
      <button className="btn-ghost px-4 py-2" onClick={() => { setError(null); setAttempt(attempt + 1); }}>Retry</button>
    </div>
  );
  if (!questions.length) return <Loading text="Loading the quiz… (first load can take up to a minute)" />;

  if (result) {
    const max = Math.max(...Object.values(result.example_mix), 1);
    return (
      <div className="max-w-3xl">
        <PageHeader eyebrow="Your risk profile" title={<span className="gold-text">{result.profile}</span>}>
          Score {result.score} / 100
        </PageHeader>
        <div className="card p-6">
          <p className="leading-relaxed text-cream/90">{result.summary}</p>
          {result.notes.map((n) => <p key={n} className="mt-3 text-sm text-amber-700/90">{n}</p>)}
        </div>
        <div className="card mt-4 p-6">
          <h2 className="font-display text-lg text-cream">A typical mix for this profile <span className="text-sm text-muted">(illustration only)</span></h2>
          <ul className="mt-4 space-y-3">
            {Object.entries(result.example_mix).map(([k, v]) => (
              <li key={k} className="grid grid-cols-[9rem_1fr_3rem] items-center gap-3 text-sm">
                <span className="text-muted">{k}</span>
                <span className="h-2 rounded-full bg-gradient-to-r from-gold-dark to-gold-light" style={{ width: `${(v / max) * 100}%` }} />
                <span className="text-right text-cream">{v}%</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">
            Risk levels that usually suit you: <span className="text-gold-light">{result.suits_risk_levels.join(", ")}</span>.
            Every fund and stock page shows its risk level so you can compare.
          </p>
        </div>
        {saved === "yes" && <p className="mt-3 text-sm text-emerald-600">Saved to your account.</p>}
        {saved === "no" && <p className="mt-3 text-sm text-rose-600">Could not save to your account.</p>}
        {enabled && !user && <p className="mt-3 text-sm text-muted"><Link href="/login" className="text-gold-light underline">Sign in</Link> to keep this result.</p>}
        <p className="mt-4 text-xs text-muted">{result.disclaimer}</p>
        <div className="mt-6 flex gap-3">
          <Link href="/mf" className="btn-gold px-5 py-2.5">Explore funds</Link>
          <button onClick={restart} className="btn-ghost px-5 py-2.5">Retake quiz</button>
        </div>
      </div>
    );
  }

  const q = questions[step];
  return (
    <div className="max-w-2xl">
      <PageHeader eyebrow="Risk profile quiz" title="How much risk are you comfortable with?" />
      <div className="flex items-center justify-between text-xs uppercase tracking-wider text-muted">
        <span>Question {step + 1} of {questions.length}</span>
        <span>{Math.round((step / questions.length) * 100)}%</span>
      </div>
      <div className="mt-2 h-1 w-full rounded-full bg-slate-900/5">
        <div className="h-1 rounded-full bg-gradient-to-r from-gold-dark to-gold-light transition-all" style={{ width: `${(step / questions.length) * 100}%` }} />
      </div>
      <h2 className="mt-8 font-display text-2xl text-cream">{q.text}</h2>
      <div className="mt-6 grid gap-3">
        {q.options.map((o, i) => (
          <button key={o.label} disabled={busy} onClick={() => choose(i)}
            className={`card p-4 text-left text-cream/90 transition hover:border-gold/50 hover:bg-indigo-50/70 ${answers[q.id] === i ? "border-gold/60" : ""}`}>
            {o.label}
          </button>
        ))}
      </div>
      {busy && <div className="mt-4"><Loading text="Calculating your profile…" /></div>}
      {step > 0 && !busy && <button onClick={() => setStep(step - 1)} className="mt-6 text-sm text-muted hover:text-gold-light">← Back</button>}
    </div>
  );
}
