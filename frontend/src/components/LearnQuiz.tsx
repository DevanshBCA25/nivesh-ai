"use client";

import { useState } from "react";
import { T } from "@/lib/i18n";
import { saveResult } from "@/lib/learnProgress";

type Q = { q: string; options: string[]; answer: number; why: string };

/** Three quick questions at the end of a guide. The best score is saved on this device. */
export default function LearnQuiz({ slug, questions }: { slug: string; questions: Q[] }) {
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const done = picked.every((p) => p !== null);
  const score = picked.filter((p, i) => p === questions[i].answer).length;

  function pick(i: number, o: number) {
    if (picked[i] !== null) return;
    const next = picked.map((p, j) => (j === i ? o : p));
    setPicked(next);
    if (next.every((p) => p !== null)) saveResult(slug, next.filter((p, j) => p === questions[j].answer).length, questions.length);
  }

  return (
    <section className="card p-5 sm:p-6" data-testid="learn-quiz">
      <div className="eyebrow"><T>Check yourself</T></div>
      <h2 className="mt-1 font-display text-2xl text-cream"><T>Quick quiz</T></h2>
      <div className="mt-4 space-y-5">
        {questions.map((q, i) => (
          <div key={q.q}>
            <div className="font-medium text-cream">{i + 1}. {q.q}</div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {q.options.map((o, k) => {
                const chosen = picked[i] === k;
                const show = picked[i] !== null;
                const cls = !show ? "border-line hover:border-gold/50 hover:bg-indigo-50/60"
                  : k === q.answer ? "border-emerald-400 bg-emerald-50 text-emerald-800"
                  : chosen ? "border-rose-300 bg-rose-50 text-rose-700" : "border-line opacity-60";
                return <button key={o} type="button" disabled={show} onClick={() => pick(i, k)} className={`rounded-xl border px-3 py-2 text-left text-sm transition ${cls}`}>{o}</button>;
              })}
            </div>
            {picked[i] !== null && <p className="mt-2 text-xs text-muted">{picked[i] === q.answer ? "Correct. " : "Not quite. "}{q.why}</p>}
          </div>
        ))}
      </div>
      {done && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 p-4 text-white">
          <div><div className="text-xs uppercase tracking-widest text-white/80">Your score</div><div className="font-display text-2xl">{score} / {questions.length}{score === questions.length ? " · Perfect!" : score >= 2 ? " · Guide complete" : ""}</div></div>
          <button type="button" onClick={() => setPicked(questions.map(() => null))} className="rounded-lg bg-white/20 px-4 py-2 text-sm hover:bg-white/30">Try again</button>
        </div>
      )}
    </section>
  );
}
