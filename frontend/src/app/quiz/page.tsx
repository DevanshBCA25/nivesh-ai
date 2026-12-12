"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";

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
  const [saved, setSaved] = useState<"yes" | "no" | null>(null);
  const { user, enabled } = useAuth();

  useEffect(() => {
    api<{ questions: Question[] }>("/quiz/questions")
      .then((d) => setQuestions(d.questions))
      .catch((e) => setError(e.message));
  }, []);

  async function choose(idx: number) {
    const q = questions[step];
    const next = { ...answers, [q.id]: idx };
    setAnswers(next);
    if (step + 1 < questions.length) {
      setStep(step + 1);
      return;
    }
    try {
      const r = await api<Result>("/quiz/score", { method: "POST", body: JSON.stringify({ answers: next }) });
      setResult(r);
      localStorage.setItem("riskProfile", JSON.stringify({ profile: r.profile, score: r.score }));
      if (supabase && user) {
        const { error: dbErr } = await supabase.from("risk_profiles").insert({
          user_id: user.id, answers: next, score: r.score, profile: r.profile,
        });
        setSaved(dbErr ? "no" : "yes");
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function restart() { setAnswers({}); setStep(0); setResult(null); setSaved(null); }

  if (error) return <p className="text-red-600">{error}</p>;
  if (!questions.length) return <p>Load ho raha hai...</p>;

  if (result) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-2xl font-bold">Aapka risk profile: <span className="text-emerald-700">{result.profile}</span></h1>
        <p className="mt-1 text-sm text-slate-500">Score: {result.score}/100</p>
        <p className="mt-4">{result.summary}</p>
        {result.notes.map((n) => <p key={n} className="mt-2 text-sm text-amber-700">{n}</p>)}
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="font-semibold">Is profile ke log aam taur pe aisa mix dekhte hain (sirf example)</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {Object.entries(result.example_mix).map(([k, v]) => (
              <li key={k} className="flex items-center gap-2">
                <span className="w-36">{k}</span>
                <span className="h-2 rounded bg-emerald-500" style={{ width: `${v * 2}px` }} />
                <span>{v}%</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-slate-600">
            Comfortable risk levels: {result.suits_risk_levels.join(", ")}. Fund page pe har fund ka risk level dikhta hai, aap match kar sakte ho.
          </p>
        </div>
        {saved === "yes" && <p className="mt-3 text-sm text-emerald-700">Aapke account mein save ho gaya.</p>}
        {saved === "no" && <p className="mt-3 text-sm text-red-600">Account mein save nahi ho paya.</p>}
        {enabled && !user && (
          <p className="mt-3 text-sm"><Link href="/login" className="text-emerald-700 underline">Login karo</Link> taaki result save rahe.</p>
        )}
        <p className="mt-3 text-xs text-slate-500">{result.disclaimer}</p>
        <div className="mt-6 flex gap-3">
          <Link href="/mf" className="rounded-lg bg-emerald-600 px-4 py-2 text-white">Funds check karo</Link>
          <button onClick={restart} className="rounded-lg border px-4 py-2">Dobara karo</button>
        </div>
      </div>
    );
  }

  const q = questions[step];
  return (
    <div className="max-w-2xl">
      <p className="text-sm text-slate-500">Sawaal {step + 1} / {questions.length}</p>
      <div className="mt-2 h-2 w-full rounded bg-slate-200">
        <div className="h-2 rounded bg-emerald-500" style={{ width: `${(step / questions.length) * 100}%` }} />
      </div>
      <h1 className="mt-6 text-xl font-semibold">{q.text}</h1>
      <div className="mt-4 grid gap-3">
        {q.options.map((o, i) => (
          <button key={o.label} onClick={() => choose(i)}
            className="rounded-lg border border-slate-300 bg-white p-4 text-left hover:border-emerald-500">
            {o.label}
          </button>
        ))}
      </div>
      {step > 0 && (
        <button onClick={() => setStep(step - 1)} className="mt-4 text-sm text-slate-500 underline">Peeche jao</button>
      )}
    </div>
  );
}
