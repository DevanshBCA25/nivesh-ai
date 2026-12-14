import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui";
import { GUIDES } from "@/lib/learn";

export function generateStaticParams() {
  return GUIDES.map((g) => ({ topic: g.slug }));
}

export default async function GuidePage({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  const g = GUIDES.find((x) => x.slug === topic);
  if (!g) notFound();
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_16rem]">
      <article className="max-w-3xl">
        <PageHeader eyebrow="Personal Finance · Learn" title={g.title}>{g.summary}</PageHeader>
        <div className="space-y-6">
          {g.sections.map((s) => (
            <section key={s.h} className="card p-5 sm:p-6">
              <h2 className="font-display text-xl text-cream">{s.h}</h2>
              {s.p.map((t) => <p key={t} className="mt-2 leading-relaxed text-cream/85">{t}</p>)}
            </section>
          ))}
        </div>
        <p className="mt-6 text-xs text-muted">General education only. Rules and rates change; check official sources before acting.</p>
      </article>
      <aside className="space-y-4">
        <Card>
          <div className="eyebrow">Try it</div>
          <ul className="mt-3 space-y-2 text-sm">{g.tools.map((t) => <li key={t.href}><Link href={t.href} className="text-gold-light hover:underline">{t.label} →</Link></li>)}</ul>
        </Card>
        <Card>
          <div className="eyebrow">More guides</div>
          <ul className="mt-3 space-y-2 text-sm">{GUIDES.filter((x) => x.slug !== g.slug).map((x) => <li key={x.slug}><Link href={`/learn/${x.slug}`} className="text-cream/90 hover:text-gold-light">{x.title}</Link></li>)}</ul>
        </Card>
      </aside>
    </div>
  );
}
