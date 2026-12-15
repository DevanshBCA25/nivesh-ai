"use client";

import Link from "next/link";
import { useState } from "react";
import AuthButton from "./AuthButton";
import { warmFor } from "@/lib/prefetch";
import { LangToggle, T } from "@/lib/i18n";
import WarmUp from "./WarmUp";

type Item = { href: string; label: string; hint?: string };
export const MENUS: { label: string; items: Item[] }[] = [
  { label: "Markets", items: [
    { href: "/markets", label: "Overview", hint: "Indices, gainers, losers, breadth" },
    { href: "/markets/indices", label: "All indices", hint: "Every NSE index, 1 day to 5 years" },
    { href: "/markets/sectors", label: "Sectors", hint: "Which sectors are moving" },
    { href: "/stocks", label: "Stocks", hint: "Health report for any NSE stock" },
    { href: "/markets/etfs", label: "ETFs", hint: "Exchange-traded funds on NSE" },
    { href: "/markets/etfs?kind=Gold", label: "Gold & silver", hint: "Commodities via gold and silver ETFs" },
    { href: "/markets/bonds", label: "Government bonds", hint: "G-Sec indices" },
    { href: "/markets/currencies", label: "Currencies", hint: "Rupee vs dollar, euro, pound…" },
    { href: "/mf", label: "Mutual funds", hint: "Analyze any fund" },
  ] },
  { label: "News", items: [
    { href: "/news", label: "Markets" },
    { href: "/news?c=economy", label: "Economy & Policy" },
    { href: "/news?c=companies", label: "Companies" },
    { href: "/news?c=tech", label: "Tech" },
    { href: "/news?c=money", label: "Personal Finance" },
    { href: "/news?c=funds", label: "Mutual Funds" },
    { href: "/news?c=ipo", label: "IPOs" },
  ] },
  { label: "Research & Tools", items: [
    { href: "/screener", label: "Stock screener", hint: "Filter stocks by numbers" },
    { href: "/compare", label: "Stock comparison", hint: "Up to five side by side" },
    { href: "/charts", label: "Advanced charts", hint: "Ranges, moving averages, vs Nifty" },
    { href: "/markets/currencies#converter", label: "Currency converter" },
    { href: "/sip", label: "SIP calculator" },
    { href: "/quiz", label: "Risk profile quiz" },
    { href: "/paper", label: "Paper trading", hint: "Practise with ₹10 lakh of virtual money" },
    { href: "/about", label: "How we work", hint: "Data sources and formulas" },
  ] },
  { label: "Personal Finance", items: [
    { href: "/portfolio", label: "My Money", hint: "Portfolio tracker" },
    { href: "/watchlists", label: "Watchlists" },
    { href: "/calculators", label: "Calculators", hint: "EMI, FD, PPF, tax, retirement…" },
    { href: "/learn", label: "Learn", hint: "Plain-English money guides" },
    { href: "/learn/banking", label: "Banking" },
    { href: "/learn/loans", label: "Loans & EMIs" },
    { href: "/learn/credit-cards", label: "Credit cards" },
    { href: "/learn/insurance", label: "Insurance" },
    { href: "/learn/taxes", label: "Taxes" },
    { href: "/learn/investing", label: "Investing basics" },
    { href: "/learn/mutual-funds", label: "Mutual funds" },
    { href: "/learn/stock-market", label: "Stock market basics" },
  ] },
];

export default function Nav() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <WarmUp />
      <header className="sticky top-0 z-30 border-b border-line bg-white/75 shadow-[0_1px_0_rgb(15_23_42/0.04),0_8px_30px_-20px_rgb(79_70_229/0.35)] backdrop-blur-xl">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 whitespace-nowrap" onClick={() => setOpen(false)}>
            <span className="logo-cube grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-amber-400 font-display text-base text-white">N</span>
            <span className="font-display text-xl text-cream">Nivesh <span className="gold-text">AI</span></span>
          </Link>

          <div className="hidden items-center gap-1 text-sm lg:flex">
            {MENUS.map((m) => (
              <div key={m.label} className="group relative">
                <button className="flex items-center gap-1 rounded-lg px-3 py-2 text-cream/85 transition group-hover:text-gold-light group-focus-within:text-gold-light">
                  <T>{m.label}</T><span className="text-[10px] opacity-60">▾</span>
                </button>
                <div className="invisible absolute left-0 top-full w-72 pt-2 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                  <div className="menu-pop rounded-2xl border border-line bg-white/95 p-2 shadow-2xl shadow-indigo-500/10 backdrop-blur-xl">
                    {m.items.map((i) => (
                      <Link key={i.href} href={i.href} onMouseEnter={() => warmFor(i.href)} onFocus={() => warmFor(i.href)} className="block rounded-lg px-3 py-2 transition hover:bg-gold/10">
                        <div className="text-cream"><T>{i.label}</T></div>
                        {i.hint && <div className="text-xs text-muted"><T>{i.hint}</T></div>}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            ))}
            <Link href="/watchlists" onMouseEnter={() => warmFor("/watchlists")} className="rounded-lg px-3 py-2 text-cream/85 hover:text-gold-light"><T>Watchlists</T></Link>
            <div className="ml-1"><LangToggle /></div>
            <div className="ml-2"><AuthButton /></div>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <LangToggle />
            <button className="rounded-lg border border-line px-3 py-2 text-sm text-cream" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? <T>Close</T> : <T>Menu</T>}
            </button>
          </div>
        </nav>

        {open && (
          <div className="max-h-[75vh] overflow-y-auto border-t border-line px-4 pb-6 lg:hidden">
            {MENUS.map((m) => (
              <div key={m.label} className="mt-4">
                <div className="eyebrow"><T>{m.label}</T></div>
                <div className="mt-2 grid grid-cols-2 gap-1">
                  {m.items.map((i) => (
                    <Link key={i.href} href={i.href} onClick={() => setOpen(false)} className="rounded-lg px-2 py-2 text-sm text-cream/90 hover:bg-gold/10"><T>{i.label}</T></Link>
                  ))}
                </div>
              </div>
            ))}
            <div className="mt-4 text-sm"><AuthButton /></div>
          </div>
        )}
      </header>
    </>
  );
}
