import type { RiskLevel } from "@/lib/api";

const colors: Record<RiskLevel, string> = {
  Low: "bg-emerald-500",
  Medium: "bg-amber-500",
  High: "bg-red-500",
  Unknown: "bg-slate-400",
};

const hinglish: Record<RiskLevel, string> = {
  Low: "Kam risk: NAV zyada upar-neeche nahi hoti",
  Medium: "Medium risk: kabhi-kabhi achhi giravat aa sakti hai",
  High: "Zyada risk: badi giravat aa sakti hai, lamba samay chahiye",
  Unknown: "Data kam hai, risk nikaal nahi paaye",
};

export default function RiskMeter({ level, score }: { level: RiskLevel; score: number | null }) {
  return (
    <div className="rounded-lg border border-slate-200 p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-500">Risk meter</span>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold text-white ${colors[level]}`}>{level}</span>
      </div>
      <div className="mt-3 h-3 w-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-red-500">
        {score !== null && (
          <div className="relative h-3" style={{ width: `${score}%` }}>
            <div className="absolute -right-1.5 -top-1 h-5 w-3 rounded bg-slate-900" aria-label={`Risk score ${score} of 100`} />
          </div>
        )}
      </div>
      <p className="mt-2 text-sm text-slate-600">{hinglish[level]}</p>
    </div>
  );
}
