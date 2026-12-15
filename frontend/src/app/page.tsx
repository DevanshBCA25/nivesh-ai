import Link from "next/link";
import { T } from "@/lib/i18n";
import HeroStage from "@/components/HeroStage";
import NewsList from "@/components/NewsList";
import { FundPreview, StockPreview } from "@/components/Previews";

const tools = [
  { href: "/markets", tag: "Markets", title: "Market overview", body: "Nifty index moves, sectors, top gainers and losers, most active stocks and market breadth for the day." },
  { href: "/watchlists", tag: "Watchlists", title: "Watch stocks you like", body: "Build several named watchlists. See price, day change, distance from the 52-week high, 1-year return and risk." },
  { href: "/mf", tag: "Mutual funds", title: "Fund analyzer", body: "Returns, volatility, worst fall, Sharpe ratio and a Low / Medium / High risk score for any Indian mutual fund." },
  { href: "/stocks", tag: "Stocks", title: "Stock health report", body: "Returns vs Nifty 50, beta, 52-week range and the points worth watching, built from NSE end-of-day data." },
  { href: "/screener", tag: "Screener", title: "Find stocks by numbers", body: "Filter NSE stocks by return, volatility, beta, fall from high and risk level. Sort any column." },
  { href: "/portfolio", tag: "Portfolio", title: "Track your holdings", body: "Add stocks and funds you own. See value, profit or loss, allocation and the combined risk of the whole portfolio." },
  { href: "/sip", tag: "SIP", title: "Goal calculator", body: "Best, average and worst outcomes for a monthly SIP, based on how a fund actually behaved in the past." },
  { href: "/quiz", tag: "Risk profile", title: "Know your comfort with risk", body: "Seven short questions. Learn which risk levels suit you before you look at any fund or stock." },
];

export default function Home() {
  return (
    <div className="space-y-20">
      <section className="grid items-center gap-12 pt-6 sm:pt-12 lg:grid-cols-[1.15fr_1fr]">
       <div className="stagger">
        <div className="eyebrow"><T>Research, not recommendations</T></div>
        <h1 className="mt-4 max-w-3xl font-display text-4xl leading-tight text-cream sm:text-6xl">
          <T>Understand your money with</T> <span className="gold-text"><T>clarity</T></span>.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted"><T k="Clear, data-driven analysis of Indian mutual funds, SIPs and stocks. We never tell you what to buy. We explain what the numbers mean, so you can decide with confidence." /></p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/quiz" className="btn-gold px-6 py-3"><T>Take the risk quiz</T></Link>
          <Link href="/markets" className="btn-ghost px-6 py-3"><T k="See today's markets" /></Link>
        </div>
        <dl className="mt-12 grid max-w-xl grid-cols-3 gap-6 border-t border-line pt-6">
          {[["Official data", "AMFI & NSE"], ["Free forever", "No paywall"], ["Plain English", "AI explanations"]].map(([a, b]) => (
            <div key={a}><dt className="font-display text-lg text-gold-light sm:text-xl"><T>{a}</T></dt><dd className="mt-1 text-xs text-muted sm:text-sm"><T>{b}</T></dd></div>
          ))}
        </dl>
       </div>
       <HeroStage />
      </section>

      <section className="space-y-10">
        <div>
          <div className="eyebrow"><T>Today at a glance</T></div>
          <h2 className="mt-2 font-display text-3xl text-cream"><T>Real numbers, ready to explore</T></h2>
        </div>
        <StockPreview title="Stocks" />
        <FundPreview title="Mutual funds" />
      </section>

      <section>
        <div className="eyebrow"><T>Tools</T></div>
        <h2 className="mt-2 font-display text-3xl text-cream"><T>Everything in one place</T></h2>
        <div className="stagger mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tools.map((t) => (
            <Link key={t.href} href={t.href} className="card group p-6" data-tilt>
              <div className="inline-block rounded-full bg-gradient-to-r from-indigo-500/10 to-fuchsia-500/10 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-gold-light"><T>{t.tag}</T></div>
              <h3 className="mt-2 font-display text-xl text-cream"><T>{t.title}</T></h3>
              <p className="mt-2 text-sm leading-relaxed text-muted"><T>{t.body}</T></p>
              <span className="mt-4 inline-block text-sm text-gold-light opacity-70 transition group-hover:translate-x-1 group-hover:opacity-100"><T>Open →</T></span>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-end justify-between">
          <div>
            <div className="eyebrow"><T>Market news</T></div>
            <h2 className="mt-2 font-display text-3xl text-cream"><T k="Today's headlines" /></h2>
          </div>
          <Link href="/news" className="text-sm text-gold-light hover:underline"><T>All news →</T></Link>
        </div>
        <div className="mt-6"><NewsList limit={5} /></div>
      </section>
    </div>
  );
}
