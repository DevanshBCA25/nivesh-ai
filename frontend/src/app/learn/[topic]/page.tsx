import Link from "next/link";
import { notFound } from "next/navigation";
import GuideArt from "@/components/GuideArt";
import GuideChart from "@/components/GuideChart";
import LearnQuiz from "@/components/LearnQuiz";
import { Card } from "@/components/ui";
import { T } from "@/lib/i18n";
import { GUIDES } from "@/lib/learn";

export function generateStaticParams() {
  return GUIDES.map((g) => ({ topic: g.slug }));
}

export default async function GuidePage({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  const g = GUIDES.find((x) => x.slug === topic);
  if (!g) notFound();
  return (
    <div className="space-y-8">
      <header className="card grid items-center gap-6 overflow-hidden p-0 md:grid-cols-[1.2fr_1fr]">
        <div className="p-6 sm:p-8">
          <div className="eyebrow">Personal Finance · Learn{g.minutes ? ` · ${g.minutes} min read` : ""}</div>
          <h1 className="mt-2 font-display text-3xl text-cream sm:text-5xl"><T>{g.title}</T></h1>
          <p className="mt-3 max-w-xl text-muted"><T>{g.summary}</T></p>
          <nav className="mt-5 flex flex-wrap gap-2 text-xs">
            {g.sections.map((s, i) => <a key={s.h} href={`#s${i}`} className="rounded-full border border-line bg-white/70 px-3 py-1 text-cream/80 hover:border-gold/50 hover:text-gold-light">{s.h}</a>)}
          </nav>
        </div>
        <GuideArt slug={g.slug} className="h-full max-h-72 w-full object-cover" />
      </header>

      {g.keyNumbers && (
        <div className="stagger grid gap-3 sm:grid-cols-3">
          {g.keyNumbers.map((k) => (
            <div key={k.label} className="card p-5" data-tilt>
              <div className="text-xs uppercase tracking-wider text-muted">{k.label}</div>
              <div className="mt-2 font-display text-2xl gold-text">{k.value}</div>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <article className="min-w-0 space-y-6">
          {g.sections.map((s, i) => (
            <section key={s.h} id={`s${i}`} className="card scroll-mt-24 p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-sm font-semibold text-white">{i + 1}</span>
                <h2 className="font-display text-xl text-cream">{s.h}</h2>
              </div>
              {s.p.map((t) => <p key={t} className="mt-3 leading-relaxed text-cream/85">{t}</p>)}
              {i === 1 && g.chart && (
                <figure className="mt-5 rounded-2xl border border-line bg-white/70 p-4">
                  <figcaption className="mb-3 text-sm font-semibold text-cream">{g.chart.title}</figcaption>
                  <GuideChart slug={g.slug} />
                  <p className="mt-2 text-xs text-muted">{g.chart.note}</p>
                </figure>
              )}
            </section>
          ))}

          {g.example && (
            <section className="card relative overflow-hidden p-5 sm:p-6">
              <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-gold-light to-gold-dark" />
              <div className="eyebrow">{g.example.title}</div>
              <ul className="mt-3 space-y-2">{g.example.lines.map((l) => <li key={l} className="flex gap-2 text-cream/90"><span className="text-gold-light">▸</span>{l}</li>)}</ul>
            </section>
          )}

          {(g.dos || g.donts) && (
            <div className="grid gap-4 md:grid-cols-2">
              {g.dos && <Card><div className="text-xs font-semibold uppercase tracking-wider text-emerald-600"><T>Good habits</T></div>
                <ul className="mt-3 space-y-2 text-sm text-cream/90">{g.dos.map((d) => <li key={d} className="flex gap-2"><span className="text-emerald-600">✓</span>{d}</li>)}</ul></Card>}
              {g.donts && <Card><div className="text-xs font-semibold uppercase tracking-wider text-rose-600"><T>Avoid</T></div>
                <ul className="mt-3 space-y-2 text-sm text-cream/90">{g.donts.map((d) => <li key={d} className="flex gap-2"><span className="text-rose-600">✕</span>{d}</li>)}</ul></Card>}
            </div>
          )}

          {g.faq && (
            <section>
              <h2 className="font-display text-2xl text-cream"><T>Common questions</T></h2>
              <div className="mt-3 space-y-2">
                {g.faq.map((f) => (
                  <details key={f.q} className="card group p-4">
                    <summary className="cursor-pointer list-none font-medium text-cream marker:hidden">
                      <span className="mr-2 inline-block text-gold-light transition group-open:rotate-90">›</span>{f.q}
                    </summary>
                    <p className="mt-2 pl-5 text-sm leading-relaxed text-muted">{f.a}</p>
                  </details>
                ))}
              </div>
            </section>
          )}
          {g.quiz && <LearnQuiz slug={g.slug} questions={g.quiz} />}
          <p className="text-xs text-muted">General education only, not advice. Rules and rates change; check official sources before acting.</p>
        </article>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card>
            <div className="eyebrow"><T>Try it</T></div>
            <ul className="mt-3 space-y-2 text-sm">{g.tools.map((t) => <li key={t.href}><Link href={t.href} className="text-gold-light hover:underline">{t.label} →</Link></li>)}</ul>
          </Card>
          <Card>
            <div className="eyebrow"><T>More guides</T></div>
            <ul className="mt-3 space-y-3 text-sm">
              {GUIDES.filter((x) => x.slug !== g.slug).map((x) => (
                <li key={x.slug}><Link href={`/learn/${x.slug}`} className="flex items-center gap-3 text-cream/90 hover:text-gold-light">
                  <GuideArt slug={x.slug} className="h-9 w-12 shrink-0 rounded-md" />{x.title}</Link></li>
              ))}
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  );
}
