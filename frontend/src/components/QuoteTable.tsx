import Link from "next/link";
import type { ReactNode } from "react";
import type { Quote } from "@/lib/api";
import { inrShort, signedPct, tone } from "@/lib/format";

export const price = (x: number | null | undefined) =>
  x === null || x === undefined ? "—" : `₹${x.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function ChangePill({ pct }: { pct: number | null | undefined }) {
  const cls = pct === null || pct === undefined ? "bg-slate-900/5 text-muted" : pct > 0 ? "bg-emerald-500/15 text-emerald-600" : pct < 0 ? "bg-rose-500/15 text-rose-600" : "bg-slate-900/5 text-cream";
  return <span className={`inline-block min-w-[4.5rem] rounded-md px-2 py-0.5 text-right text-xs font-semibold tabular-nums ${cls}`}>{signedPct(pct, 2)}</span>;
}

export default function QuoteTable({ rows, extra }: { rows: Quote[]; extra?: (q: Quote) => ReactNode }) {
  return (
    <table className="w-full whitespace-nowrap text-sm">
      <thead className="text-left text-xs uppercase tracking-wider text-muted">
        <tr className="border-b border-line">
          <th className="p-3">Symbol</th><th className="p-3 text-right">Price</th><th className="p-3 text-right">Change</th>
          <th className="p-3 text-right">Change %</th><th className="hidden p-3 text-right sm:table-cell">Traded value</th>
          {extra && <th className="p-3" />}
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {rows.map((q) => (
          <tr key={q.symbol} className="hover:bg-indigo-50/70">
            <td className="p-3">
              <Link href={`/stocks/${encodeURIComponent(q.symbol)}`} className="font-semibold text-gold-light hover:underline">{q.symbol}</Link>
              <div className="max-w-[11rem] truncate text-xs text-muted">{q.name}</div>
            </td>
            <td className="p-3 text-right tabular-nums text-cream">{price(q.close)}</td>
            <td className={`p-3 text-right tabular-nums ${tone(q.change)}`}>{q.change === null ? "—" : `${q.change > 0 ? "+" : ""}${q.change.toFixed(2)}`}</td>
            <td className="p-3 text-right"><ChangePill pct={q.change_pct} /></td>
            <td className="hidden p-3 text-right tabular-nums text-cream/90 sm:table-cell">{q.turnover ? inrShort(q.turnover) : "—"}</td>
            {extra && <td className="p-3 text-right">{extra(q)}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
