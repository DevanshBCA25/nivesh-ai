"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { PageHeader } from "@/components/ui";
import * as C from "@/lib/calc";
import { inr, inrShort } from "@/lib/format";

const TABS: { key: string; label: string; hint: string }[] = [
  { key: "emi", label: "Loan EMI", hint: "Home, car, personal or education loan" },
  { key: "lumpsum", label: "Lumpsum", hint: "One-time investment growth" },
  { key: "fd", label: "Fixed deposit", hint: "FD maturity value" },
  { key: "rd", label: "Recurring deposit", hint: "Monthly RD maturity" },
  { key: "ppf", label: "PPF", hint: "Public Provident Fund over 15 years" },
  { key: "retirement", label: "Retirement", hint: "How big a corpus you may need" },
  { key: "goal", label: "Goal planner", hint: "Monthly SIP needed for a goal" },
  { key: "inflation", label: "Inflation", hint: "What things will cost later" },
  { key: "cagr", label: "CAGR", hint: "Yearly growth rate between two values" },
  { key: "tax", label: "Income tax", hint: "New vs old regime, FY 2026-27" },
];

function Field({ label, value, set, step = "any", suffix }: { label: string; value: number; set: (n: number) => void; step?: string; suffix?: string }) {
  return (
    <label className="text-sm text-muted">{label}
      <div className="relative mt-1.5">
        <input type="number" step={step} min={0} value={Number.isFinite(value) ? value : ""} onChange={(e) => set(Number(e.target.value))} className="input pr-12" />
        {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">{suffix}</span>}
      </div>
    </label>
  );
}

function Out({ items, note }: { items: [string, string, string?][]; note?: ReactNode }) {
  return (
    <div className="mt-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {items.map(([l, v, cls]) => (
          <div key={l} className="card p-4"><div className="text-xs uppercase tracking-wider text-muted">{l}</div>
            <div className={`mt-1.5 font-display text-2xl ${cls ?? "text-cream"}`} data-testid={`out-${l}`}>{v}</div></div>
        ))}
      </div>
      {note && <p className="mt-3 text-xs text-muted">{note}</p>}
    </div>
  );
}

function Emi() {
  const [p, setP] = useState(2500000), [r, setR] = useState(8.5), [y, setY] = useState(20);
  const res = C.emi(p, r, y);
  const presets: [string, number, number, number][] = [["Home", 2500000, 8.5, 20], ["Car", 800000, 9.5, 5], ["Personal", 300000, 13, 3], ["Education", 1000000, 10, 7]];
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">{presets.map(([n, a, b, c]) => <button key={n} onClick={() => { setP(a); setR(b); setY(c); }} className="btn-ghost px-3 py-1 text-xs">{n} loan example</button>)}</div>
      <div className="grid gap-4 sm:grid-cols-3"><Field label="Loan amount" value={p} set={setP} suffix="₹" /><Field label="Interest rate" value={r} set={setR} suffix="% / yr" /><Field label="Tenure" value={y} set={setY} suffix="years" /></div>
      <Out items={[["Monthly EMI", inr(res.emi), "gold-text"], ["Total interest", inrShort(res.interest), "text-rose-600"], ["Total paid", inrShort(res.total)]]}
        note={`Interest is ${((res.interest / p) * 100).toFixed(0)}% of the loan amount. Prepaying early in the loan saves the most interest.`} />
      <details className="card mt-4 p-4"><summary className="cursor-pointer text-sm text-gold-light">Year-by-year schedule</summary>
        <table className="mt-3 w-full text-sm"><thead className="text-left text-xs uppercase text-muted"><tr><th className="py-1">Year</th><th className="text-right">Principal</th><th className="text-right">Interest</th><th className="text-right">Balance</th></tr></thead>
          <tbody>{res.schedule.map((s) => <tr key={s.year} className="border-t border-line"><td className="py-1.5 text-cream/90">{s.year}</td><td className="text-right text-cream/90">{inr(s.principal)}</td><td className="text-right text-rose-600">{inr(s.interest)}</td><td className="text-right text-cream/90">{inr(s.balance)}</td></tr>)}</tbody></table>
      </details>
    </>
  );
}

function Lumpsum() {
  const [p, setP] = useState(100000), [r, setR] = useState(11), [y, setY] = useState(10);
  const res = C.lumpsum(p, r, y);
  return (<><div className="grid gap-4 sm:grid-cols-3"><Field label="Amount invested" value={p} set={setP} suffix="₹" /><Field label="Expected return" value={r} set={setR} suffix="% / yr" /><Field label="Years" value={y} set={setY} /></div>
    <Out items={[["Invested", inrShort(p)], ["Estimated value", inrShort(res.value), "gold-text"], ["Gain", inrShort(res.gain), "text-emerald-600"]]} note="Uses a fixed yearly return. Real market returns go up and down; this is an estimate, not a promise." /></>);
}

function Fd() {
  const [p, setP] = useState(100000), [r, setR] = useState(7), [y, setY] = useState(3);
  const res = C.fd(p, r, y, 4);
  return (<><div className="grid gap-4 sm:grid-cols-3"><Field label="Deposit" value={p} set={setP} suffix="₹" /><Field label="Interest rate" value={r} set={setR} suffix="% / yr" /><Field label="Years" value={y} set={setY} /></div>
    <Out items={[["Deposit", inrShort(p)], ["Maturity value", inrShort(res.value), "gold-text"], ["Interest earned", inrShort(res.interest), "text-emerald-600"]]} note="Compounded every quarter, as most Indian banks do. FD interest is taxed at your income-tax slab rate." /></>);
}

function Rd() {
  const [m, setM] = useState(5000), [r, setR] = useState(7), [n, setN] = useState(24);
  const res = C.rd(m, r, n);
  return (<><div className="grid gap-4 sm:grid-cols-3"><Field label="Monthly deposit" value={m} set={setM} suffix="₹" /><Field label="Interest rate" value={r} set={setR} suffix="% / yr" /><Field label="Months" value={n} set={setN} step="1" /></div>
    <Out items={[["You deposit", inrShort(res.invested)], ["Maturity value", inrShort(res.value), "gold-text"], ["Interest earned", inrShort(res.interest), "text-emerald-600"]]} note="Standard bank method: monthly instalments, interest compounded quarterly." /></>);
}

function Ppf() {
  const [a, setA] = useState(150000), [r, setR] = useState(7.1), [y, setY] = useState(15);
  const res = C.ppf(Math.min(a, 150000), r, y);
  return (<><div className="grid gap-4 sm:grid-cols-3"><Field label="Yearly deposit (max ₹1.5 lakh)" value={a} set={setA} suffix="₹" /><Field label="Interest rate" value={r} set={setR} suffix="% / yr" /><Field label="Years (15 + 5-year extensions)" value={y} set={setY} step="1" /></div>
    <Out items={[["You deposit", inrShort(res.invested)], ["Maturity value", inrShort(res.value), "gold-text"], ["Interest earned", inrShort(res.interest), "text-emerald-600"]]} note="Government sets the PPF rate every quarter; check the current rate. Deposits made before the 5th of the month earn that month's interest. Interest and maturity are tax-free." /></>);
}

function Retirement() {
  const [o, setO] = useState({ age: 30, retireAge: 60, lifeAge: 85, monthlyExpense: 50000, inflationPct: 6, preReturnPct: 11, postReturnPct: 7, existing: 0 });
  const set = (k: keyof typeof o) => (n: number) => setO({ ...o, [k]: n });
  const res = C.retirement(o);
  return (<><div className="grid gap-4 sm:grid-cols-4">
    <Field label="Your age" value={o.age} set={set("age")} step="1" /><Field label="Retire at" value={o.retireAge} set={set("retireAge")} step="1" /><Field label="Plan till age" value={o.lifeAge} set={set("lifeAge")} step="1" />
    <Field label="Monthly expenses today" value={o.monthlyExpense} set={set("monthlyExpense")} suffix="₹" /><Field label="Inflation" value={o.inflationPct} set={set("inflationPct")} suffix="%" />
    <Field label="Return before retiring" value={o.preReturnPct} set={set("preReturnPct")} suffix="%" /><Field label="Return after retiring" value={o.postReturnPct} set={set("postReturnPct")} suffix="%" /><Field label="Savings you already have" value={o.existing} set={set("existing")} suffix="₹" />
  </div>
    <Out items={[["Corpus needed at retirement", inrShort(res.corpus), "gold-text"], ["Yearly expenses in year one", inrShort(res.firstYearExpense)], ["Monthly SIP to close the gap", inr(res.monthlySip), "text-emerald-600"]]}
      note={`Your current savings could grow to about ${inrShort(res.existingGrown)}. Assumes expenses rise with inflation every year. Rough planning estimate only.`} /></>);
}

function Goal() {
  const [t, setT] = useState(2000000), [y, setY] = useState(10), [r, setR] = useState(11), [i, setI] = useState(6);
  const future = C.inflation(t, i, y).future;
  const sip = C.sipNeeded(future, r, y);
  return (<><div className="grid gap-4 sm:grid-cols-4"><Field label="Goal cost in today's money" value={t} set={setT} suffix="₹" /><Field label="Years to goal" value={y} set={setY} step="1" /><Field label="Expected return" value={r} set={setR} suffix="%" /><Field label="Inflation" value={i} set={setI} suffix="%" /></div>
    <Out items={[["Goal cost then", inrShort(future)], ["Monthly SIP needed", inr(sip), "gold-text"], ["Total you put in", inrShort(sip * y * 12)]]} note={<>For best / average / worst ranges based on a real fund&apos;s history, use the <Link href="/sip" className="text-gold-light underline">SIP calculator</Link>.</>} /></>);
}

function Inflation() {
  const [c, setC] = useState(100000), [r, setR] = useState(6), [y, setY] = useState(10);
  const res = C.inflation(c, r, y);
  return (<><div className="grid gap-4 sm:grid-cols-3"><Field label="Amount today" value={c} set={setC} suffix="₹" /><Field label="Inflation" value={r} set={setR} suffix="% / yr" /><Field label="Years" value={y} set={setY} /></div>
    <Out items={[["Same things will cost", inrShort(res.future), "text-rose-600"], ["Today's money will be worth", inrShort(res.todayValueOfAmount), "gold-text"], ["Price rise", `${((res.future / c - 1) * 100).toFixed(0)}%`]]} note="India's retail inflation has often been 4–7% a year; education and health costs usually rise faster." /></>);
}

function Cagr() {
  const [a, setA] = useState(100000), [b, setB] = useState(250000), [y, setY] = useState(7);
  const g = a > 0 && b > 0 && y > 0 ? C.cagr(a, b, y) : NaN;
  return (<><div className="grid gap-4 sm:grid-cols-3"><Field label="Start value" value={a} set={setA} suffix="₹" /><Field label="End value" value={b} set={setB} suffix="₹" /><Field label="Years" value={y} set={setY} /></div>
    <Out items={[["CAGR", Number.isFinite(g) ? `${(g * 100).toFixed(2)}%` : "—", "gold-text"], ["Total growth", `${((b / a - 1) * 100).toFixed(1)}%`], ["Money multiplied", `${(b / a).toFixed(2)}×`]]} note="CAGR is the steady yearly rate that turns the start value into the end value. It hides the ups and downs along the way." /></>);
}

function Tax() {
  const [o, setO] = useState({ salary: 1500000, otherIncome: 0, oldDeductions: 200000, salaried: true });
  const res = C.incomeTax(o);
  const better = res.new.tax === res.old.tax ? "Both regimes give the same tax." : res.new.tax < res.old.tax ? `New regime is lower by ${inr(res.old.tax - res.new.tax)}.` : `Old regime is lower by ${inr(res.new.tax - res.old.tax)}.`;
  return (<>
    <div className="grid gap-4 sm:grid-cols-3">
      <Field label="Salary (yearly, gross)" value={o.salary} set={(n) => setO({ ...o, salary: n })} suffix="₹" />
      <Field label="Other income (interest, rent…)" value={o.otherIncome} set={(n) => setO({ ...o, otherIncome: n })} suffix="₹" />
      <Field label="Old-regime deductions (80C, 80D, HRA, home loan…)" value={o.oldDeductions} set={(n) => setO({ ...o, oldDeductions: n })} suffix="₹" />
    </div>
    <label className="mt-3 flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={o.salaried} onChange={(e) => setO({ ...o, salaried: e.target.checked })} /> I am salaried (standard deduction ₹75,000 new / ₹50,000 old)</label>
    <Out items={[["New regime tax", inr(res.new.tax), "gold-text"], ["Old regime tax", inr(res.old.tax)], ["Difference", inr(Math.abs(res.new.tax - res.old.tax)), "text-emerald-600"]]}
      note={<>{better} Includes 4% cess and rebates (no tax up to ₹12 lakh taxable income in the new regime, ₹5 lakh in the old). Resident individuals below 60; surcharge above ₹50 lakh, special-rate income (like capital gains) and senior-citizen slabs are not included. Check with the Income Tax Department or a tax professional before filing.</>} />
  </>);
}

const VIEWS: Record<string, () => ReactNode> = { emi: Emi, lumpsum: Lumpsum, fd: Fd, rd: Rd, ppf: Ppf, retirement: Retirement, goal: Goal, inflation: Inflation, cagr: Cagr, tax: Tax };

export default function Calculators() {
  const c = useSearchParams().get("c") ?? "emi";
  const tab = TABS.find((t) => t.key === c) ?? TABS[0];
  const View = VIEWS[tab.key];
  return (
    <div>
      <PageHeader eyebrow="Personal Finance" title="Calculators">Quick estimates for everyday money decisions. Change any number and the results update instantly.</PageHeader>
      <div className="grid gap-6 lg:grid-cols-[15rem_1fr]">
        <nav className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
          {TABS.map((t) => (
            <Link key={t.key} href={`/calculators?c=${t.key}`} scroll={false}
              className={`whitespace-nowrap rounded-xl px-4 py-2.5 text-sm lg:whitespace-normal ${t.key === tab.key ? "bg-gold/15 text-gold-light ring-1 ring-gold/40" : "text-cream/85 hover:bg-slate-900/5"}`}>
              {t.label}<span className="hidden text-xs text-muted lg:block">{t.hint}</span>
            </Link>
          ))}
          <Link href="/sip" className="whitespace-nowrap rounded-xl px-4 py-2.5 text-sm text-cream/85 hover:bg-slate-900/5">SIP (fund history) →</Link>
        </nav>
        <section className="card min-w-0 p-5 sm:p-6">
          <h2 className="font-display text-2xl text-cream">{tab.label}</h2>
          <p className="mb-5 mt-1 text-sm text-muted">{tab.hint}</p>
          <View key={tab.key} />
        </section>
      </div>
    </div>
  );
}
