import type { Metadata } from "next";
import Link from "next/link";
import { Card, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "How Nivesh AI works · data, formulas and our promise" };

const SOURCES = [
  ["Stock prices", "NSE bhavcopy (end-of-day file published by NSE)", "Every trading day, about 11 PM IST", "Adjusted for splits and bonus issues"],
  ["Index levels", "NSE index closing values", "Every trading day", "Nifty 50, sector, broad and G-Sec indices"],
  ["Mutual fund NAV", "AMFI daily NAV file and mfapi.in history", "Every business day", "All open schemes registered with AMFI"],
  ["Currencies", "European Central Bank rates via Frankfurter", "Every working day", "Reference rates, not bank rates"],
  ["News", "Economic Times, Mint and Business Standard RSS feeds", "Once a day", "Headlines link to the publisher; we never copy articles"],
];

const FORMULAS = [
  ["Return (per year)", "CAGR = (end value ÷ start value)^(1 ÷ years) − 1", "The steady yearly growth rate that would turn the start value into the end value."],
  ["Volatility", "Standard deviation of daily returns × √252", "How much the price swings in a typical year. Higher means a bumpier ride."],
  ["Worst fall (max drawdown)", "Largest fall from any peak to the lowest point after it", "The biggest loss someone who bought at the top would have seen."],
  ["Sharpe ratio", "(Return − 6.5% risk-free rate) ÷ volatility", "Return earned for each unit of risk taken."],
  ["Beta", "Covariance(stock, Nifty 50) ÷ variance(Nifty 50), daily returns, 1 year", "If the market moved 1%, the stock moved about this many %."],
  ["Fund risk score (0–100)", "70 points from volatility (full at 30%) + 30 points from worst fall (full at 60%)", "Low below 25, Medium below 50, High from 50."],
  ["Stock risk score (0–100)", "60 from volatility (full at 60%) + 25 from worst fall (full at 80%) + 15 from beta (full at 2)", "Low below 35, Medium below 55, High from 55."],
  ["Past ranges", "Yearly return of every rolling period (e.g. every 5-year window) in the history", "Shown as worst / median / best. Based on past data, not a promise."],
];

export default function AboutPage() {
  return (
    <div className="space-y-10">
      <PageHeader eyebrow="Trust" title="How Nivesh AI works">
        Where every number comes from, how we calculate it, and why we will never tell you what to buy.
      </PageHeader>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          ["Education, not advice", "We are not a SEBI-registered investment adviser or research analyst. We show data, risk and history. We never say buy, sell or hold, give target prices or promise returns."],
          ["Official data", "Prices come from NSE and AMFI files, not from scraped websites. Every page shows the date of its data."],
          ["Your data stays yours", "Portfolio, watchlists, paper trades and quiz progress stay in your browser. If you sign in, only your saved quiz result and fund watchlist are stored, protected so only you can read them."],
        ].map(([h, p]) => (
          <div key={h} className="card p-6" data-tilt>
            <h2 className="font-display text-xl text-cream">{h}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{p}</p>
          </div>
        ))}
      </section>

      <section>
        <h2 className="font-display text-2xl text-cream">Data sources</h2>
        <div className="card mt-4 overflow-x-auto">
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-muted"><tr className="border-b border-line"><th className="p-3">Data</th><th className="p-3">Source</th><th className="p-3">Updated</th><th className="p-3">Notes</th></tr></thead>
            <tbody className="divide-y divide-line">{SOURCES.map(([a, b, c, d]) => <tr key={a}><td className="p-3 font-semibold text-cream">{a}</td><td className="p-3 text-cream/90">{b}</td><td className="p-3 text-muted">{c}</td><td className="p-3 text-muted">{d}</td></tr>)}</tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl text-cream">Formulas we use</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {FORMULAS.map(([h, f, p]) => (
            <Card key={h}>
              <div className="font-semibold text-cream">{h}</div>
              <code className="mt-2 block rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-900">{f}</code>
              <p className="mt-2 text-sm text-muted">{p}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-display text-xl text-cream">AI explanations</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">The plain-English summaries are written by an AI model from the numbers on the page. It is told to explain, never to recommend, and to repeat that past returns are not a promise. If the AI is unavailable, a simple template is used instead. AI can make mistakes: the numbers on the page are the source of truth.</p>
        </Card>
        <Card>
          <h2 className="font-display text-xl text-cream">Limits you should know</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
            <li>Prices are end-of-day unless a page says &quot;live&quot;.</li>
            <li>Stock history in our database starts from September 2025, so some 3 and 5-year numbers are not available yet.</li>
            <li>Taxes, fees and dividends are not included in returns unless stated.</li>
            <li>Paper trading uses closing prices; real trades also pay brokerage and taxes.</li>
          </ul>
        </Card>
      </section>

      <p className="text-sm text-muted">Found a wrong number? The code is open: <Link href="https://github.com/DevanshBCA25/nivesh-ai/issues" className="text-gold-light underline">report it on GitHub</Link>.</p>
    </div>
  );
}
