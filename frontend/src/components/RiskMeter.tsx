import type { RiskLevel } from "@/lib/api";

const badge: Record<RiskLevel, string> = {
  Low: "bg-emerald-500/15 text-emerald-600 border-emerald-400/30",
  Medium: "bg-amber-400/20 text-amber-700 border-amber-400/30",
  High: "bg-rose-500/15 text-rose-600 border-rose-400/30",
  Unknown: "bg-slate-900/5 text-muted border-line",
};

const text: Record<RiskLevel, string> = {
  Low: "Low risk: the value has moved up and down relatively little.",
  Medium: "Medium risk: noticeable falls have happened from time to time.",
  High: "High risk: large falls have happened; needs a long time horizon.",
  Unknown: "Not enough data to measure risk yet.",
};

export function RiskBadge({ level }: { level: RiskLevel }) {
  return <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge[level]}`}>{level}</span>;
}

export default function RiskMeter({ level, score, note }: { level: RiskLevel; score: number | null; note?: string }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wider text-muted">Risk meter{note ? ` · ${note}` : ""}</span>
        <RiskBadge level={level} />
      </div>
      <div className="relative mt-5 h-2 w-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 opacity-90">
        {score !== null && (
          <div className="absolute -top-1.5 h-5 w-5 rounded-full border-2 border-white bg-cream shadow-lg"
            style={{ left: `calc(${Math.min(Math.max(score, 0), 100)}% - 10px)` }} aria-label={`Risk score ${score} of 100`} />
        )}
      </div>
      <div className="mt-2 flex justify-between text-[10px] uppercase tracking-wider text-muted"><span>Low</span><span>High</span></div>
      <p className="mt-3 text-sm text-muted">{text[level]}</p>
    </div>
  );
}
