"use client";

import { useEffect, useState } from "react";
import { T } from "@/lib/i18n";
import { badges, loadProgress, passed, type Progress } from "@/lib/learnProgress";

/** Progress bar and badges on the Learn page, read from this browser. */
export default function LearnProgress({ slugs }: { slugs: string[] }) {
  const [p, setP] = useState<Progress>({});
  useEffect(() => {
    const read = () => setP(loadProgress());
    const t = setTimeout(read, 0);
    window.addEventListener("nivesh-learn", read);
    return () => { clearTimeout(t); window.removeEventListener("nivesh-learn", read); };
  }, []);
  const done = slugs.filter((s) => passed(p[s])).length;
  return (
    <div className="card mb-8 grid gap-5 p-5 sm:p-6 md:grid-cols-[1fr_auto]" data-testid="learn-progress">
      <div>
        <div className="eyebrow"><T>Your progress</T></div>
        <div className="mt-1 font-display text-2xl text-cream">{done} of {slugs.length} guides completed</div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-900/10">
          <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 transition-all duration-700" style={{ width: `${(done / slugs.length) * 100}%` }} />
        </div>
        <p className="mt-2 text-xs text-muted">Finish the quick quiz at the end of each guide (2 of 3 right) to complete it. Saved on this device.</p>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {badges(p, slugs.length).map((b) => (
          <div key={b.name} title={b.hint} className={`grid w-20 place-items-center rounded-xl border p-2 text-center ${b.got ? "border-gold/40 bg-indigo-50" : "border-line opacity-40 grayscale"}`}>
            <div className="text-2xl">{b.icon}</div>
            <div className="mt-1 text-[10px] font-semibold leading-tight text-cream">{b.name}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
